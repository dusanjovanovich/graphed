import { createSelector, type Reducer } from '@reduxjs/toolkit'

import type { RootState } from '../index'
import type { EditorState } from '../editor/slice'
import { undoable, type History } from '../undoable'
import { pruneByIds, type KeepKey } from './prune-by-ids'
import { pruners } from './pruners'
import { documentReducer, starters, type LazyDocuments } from './slice'

type Doc<K extends keyof LazyDocuments> = LazyDocuments[K]['present']

// inject's types want each kind's key as a literal; registerDocument's own
// signature ties the reducer to its kind instead
const inject = documentReducer.inject.bind(documentReducer) as (slice: {
  reducerPath: string
  reducer: Reducer
}) => void

// Adds a lazily loaded kind's document to the store: its reducer with an
// undo history, its starter (what reads see before any action reaches it)
// and how the editor's session follows it: the selection keeps to the
// document's `elements`, and a key being typed as `keepKey` says (see
// pruneByIds). Called once, by the kind's
// module, so loading that module is what adds the document. Gives back the
// document's selectors: the document itself, and the engine's view of it.
export function registerDocument<K extends keyof LazyDocuments, V>(
  kind: K,
  reducer: Reducer<Doc<K>>,
  session: { elements: (document: Doc<K>) => Iterable<string>; keepKey: KeepKey },
  createView: (document: Doc<K>) => V,
) {
  const history = undoable(reducer, { scope: kind })
  inject({ reducerPath: kind, reducer: history })
  const starter = history(undefined, { type: '@@document/init' })
  Object.assign(starters, { [kind]: starter })
  const prune = (editor: EditorState, document: Doc<K>) =>
    pruneByIds(editor, session.elements(document), session)
  Object.assign(pruners, { [kind]: prune })
  const select = (state: RootState): Doc<K> => {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the slice injected above under `kind` is this history; the store's type can't follow a generic key
    const injected = state.document[kind] as History<Doc<K>> | undefined
    return (injected ?? starter).present
  }
  const selectView = createSelector(select, (document): V => createView(document))
  return { select, selectView }
}
