import { combineReducers, type UnknownAction } from '@reduxjs/toolkit'

import type {
  BinaryTree,
  Btree,
  Graph,
  Heap,
  Huffman,
  SegmentTree,
  Trie,
  UfForest,
} from '@graphed/engine'

import { pruneGraphSession } from './document/graph/prune'
import { pruners } from './document/pruners'
import { documentKinds, documentReducer, type LazyDocuments } from './document/slice'
import { editorSlice, type EditorState } from './editor/slice'
import { playerSlice, type PlayerState } from './player/slice'
import { preferencesSlice, type PreferencesState } from './preferences/slice'
import type { History } from './undoable'

// One slice per kind of state:
//   document     what the user builds, one per structure; undoable, shareable
//   editor       session UI state; neither persisted nor undoable
//   player       where the Run view is in a trace; session only
//   preferences  per-device settings; persisted by a listener
const combined = combineReducers({
  document: documentReducer,
  editor: editorSlice.reducer,
  player: playerSlice.reducer,
  preferences: preferencesSlice.reducer,
})

export type RootState = ReturnType<typeof combined>

// How each structure's editor session is kept consistent with its document.
function pruneSession(state: RootState): EditorState {
  const { editor, document } = state
  if (editor.structure === 'graph') return pruneGraphSession(editor, document.graph.present)
  const docs: Partial<LazyDocuments> = document
  return pruneLazy(editor, editor.structure, docs[editor.structure])
}

// another kind's pruner and document arrive with its module
function pruneLazy<K extends keyof LazyDocuments>(
  editor: EditorState,
  kind: K,
  history: LazyDocuments[K] | undefined,
): EditorState {
  const prune = pruners[kind]
  return history && prune ? prune(editor, history.present) : editor
}

// Cross-slice invariant: the editor never refers to what its structure's
// document no longer has.
function pruneEditor(state: RootState): RootState {
  const editor = pruneSession(state)
  return editor === state.editor ? state : { ...state, editor }
}

// Cross-slice invariant: another version of the document the player runs on
// is another trace, so the player goes back to the first step and stops.
// Before Run has opened anything, any document counts.
function resetPlayer(before: Partial<RootState> | undefined, state: RootState): RootState {
  const previous = before?.document
  if (previous === undefined || previous === state.document) return state
  const { player } = state
  if (player.index === 0 && !player.playing) return state
  const watched = documentKinds.filter(
    (kind) => player.structure === null || kind === player.structure,
  )
  if (watched.every((kind) => previous[kind]?.present === state.document[kind]?.present)) {
    return state
  }
  // a step a link left pending belongs to the document it was shared with
  return { ...state, player: { ...player, index: 0, playing: false, opening: null } }
}

// accepts a partial state too: RTK passes the preloaded state through here
export function rootReducer(
  state: Partial<RootState> | undefined,
  action: UnknownAction,
): RootState {
  return resetPlayer(state, pruneEditor(combined(state, action)))
}

// documented shape, checked by a type test
export interface RootStateShape {
  // another kind's document is there once its module has loaded
  document: {
    graph: History<Graph>
    tree?: History<BinaryTree>
    heap?: History<Heap>
    btree?: History<Btree>
    trie?: History<Trie>
    huffman?: History<Huffman>
    'union-find'?: History<UfForest>
    'segment-tree'?: History<SegmentTree>
  }
  editor: EditorState
  player: PlayerState
  preferences: PreferencesState
}
