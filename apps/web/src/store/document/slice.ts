import { combineSlices } from '@reduxjs/toolkit'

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

import { undoable, type History } from '../undoable'
import { graphSlice } from './graph/slice'

// The documents: what the user builds, one per structure kind, each with
// its own undo history, so switching structures keeps each one's work.
// The graph's is there from the start (the app's first structure);
// another structure's joins the store the first time its module loads
// (its Build, Run or Learn, a link, a preset), so the first page loads
// none of the other structures' ops, presets and schemas.
export interface LazyDocuments {
  tree: History<BinaryTree>
  heap: History<Heap>
  btree: History<Btree>
  trie: History<Trie>
  huffman: History<Huffman>
  'union-find': History<UfForest>
  'segment-tree': History<SegmentTree>
}

export const documentReducer = combineSlices({
  reducerPath: 'graph' as const,
  reducer: undoable<Graph>(graphSlice.reducer, { scope: 'graph' }),
}).withLazyLoadedSlices<LazyDocuments>()

// the structures the store keeps a document for
export type DocumentKind = 'graph' | keyof LazyDocuments
// the same, as a list
export const documentKinds: readonly DocumentKind[] = [
  'graph',
  'tree',
  'heap',
  'btree',
  'trie',
  'huffman',
  'union-find',
  'segment-tree',
]

export const isDocumentKind = (kind: string): kind is DocumentKind =>
  documentKinds.some((k) => k === kind)

// Each injected kind's history before its first change, for reads that
// come before any action has reached it. A kind's module sets it when it
// injects its document (documentReducer.inject).
export const starters: { [K in keyof LazyDocuments]?: LazyDocuments[K] } = {}

export const starterHistory = <K extends keyof LazyDocuments>(kind: K) => starters[kind]

// the modules that inject the other kinds, for what needs one before it
// dispatches to it (a link that opens a tree)
const lazyDocuments: Record<keyof LazyDocuments, () => Promise<unknown>> = {
  tree: () => import('../tree'),
  heap: () => import('../heap'),
  btree: () => import('../btree'),
  trie: () => import('../trie'),
  huffman: () => import('../huffman'),
  'union-find': () => import('../union-find'),
  'segment-tree': () => import('../segment-tree'),
}

export const loadDocument = (kind: DocumentKind): Promise<unknown> =>
  kind === 'graph' ? Promise.resolve() : lazyDocuments[kind]()

export { documentLoaded, type LoadedDocument } from './loaded'
export * from './graph/slice'
