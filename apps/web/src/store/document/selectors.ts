import { createSelector } from '@reduxjs/toolkit'

import { createGraphView, type EdgeId, type NodeId } from '@graphed/engine'

import type { RootState } from '../index'
import type { LoadedDocument } from './loaded'
import { isDocumentKind, starterHistory, type DocumentKind } from './slice'

// A kind's document as it is now. `kind` may come from elsewhere (an
// algorithm's structure): undefined for a kind the store keeps none of.
export function selectDocumentOf(state: RootState, kind: string): unknown {
  if (!isDocumentKind(kind)) return undefined
  if (kind === 'graph') return state.document.graph.present
  return (state.document[kind] ?? starterHistory(kind))?.present
}
// A kind's document as it is now, tagged with its kind (to share it).
// Another kind than the graph's is read once its module has loaded: the
// views that ask (Run's picker, sharing) show that kind, so it has.
const notLoaded = (kind: string) => new Error(`The ${kind}'s document hasn't loaded`)
function historyOf<K extends Exclude<DocumentKind, 'graph'>>(state: RootState, kind: K) {
  const history = state.document[kind] ?? starterHistory(kind)
  if (!history) throw notLoaded(kind)
  return history
}
const loaded: {
  [K in DocumentKind]: (state: RootState) => Extract<LoadedDocument, { kind: K }>
} = {
  graph: (state) => ({ kind: 'graph', structure: state.document.graph.present }),
  tree: (state) => ({ kind: 'tree', structure: historyOf(state, 'tree').present }),
  heap: (state) => ({ kind: 'heap', structure: historyOf(state, 'heap').present }),
  btree: (state) => ({ kind: 'btree', structure: historyOf(state, 'btree').present }),
  trie: (state) => ({ kind: 'trie', structure: historyOf(state, 'trie').present }),
  huffman: (state) => ({ kind: 'huffman', structure: historyOf(state, 'huffman').present }),
  'union-find': (state) => ({
    kind: 'union-find',
    structure: historyOf(state, 'union-find').present,
  }),
  'segment-tree': (state) => ({
    kind: 'segment-tree',
    structure: historyOf(state, 'segment-tree').present,
  }),
}
export const selectLoadedDocument = (state: RootState, kind: DocumentKind): LoadedDocument =>
  loaded[kind](state)

export const selectCanUndo = (state: RootState, kind: DocumentKind) =>
  (state.document[kind]?.past.length ?? 0) > 0
export const selectCanRedo = (state: RootState, kind: DocumentKind) =>
  (state.document[kind]?.future.length ?? 0) > 0

export const selectGraph = (state: RootState) => state.document.graph.present
export const selectGraphView = createSelector(selectGraph, createGraphView)
export const selectIsDirected = (state: RootState) => selectGraph(state).directed
export const selectIsWeighted = (state: RootState) => selectGraph(state).weighted
export const selectNodeLabel = (state: RootState, id: NodeId) => selectGraphView(state).label(id)
// an edge's name ("A–B") and its weight, if it has one
export const selectEdgeLabel = (state: RootState, id: EdgeId) => selectGraphView(state).label(id)
export const selectEdgeWeight = (state: RootState, id: EdgeId) =>
  selectGraphView(state).edge(id)?.weight
