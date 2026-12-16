import type { EditorState } from '../editor/slice'
import type { LazyDocuments } from './slice'

// How the editor's session is kept consistent with a lazily loaded kind's
// document: registered by the kind's module (store/tree, store/heap and the rest) when it
// loads, so the root reducer doesn't load every structure's elements.
export const pruners: {
  [K in keyof LazyDocuments]?: (
    editor: EditorState,
    document: LazyDocuments[K]['present'],
  ) => EditorState
} = {}
