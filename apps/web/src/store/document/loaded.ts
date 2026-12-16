import { createAction } from '@reduxjs/toolkit'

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

// A whole document loaded at once, by its kind: a preset, a random one, an
// import, a link. One action for every kind, so what resets on a load
// (the editor's selection) listens to it whatever is loaded; only that
// kind's document changes.
export type LoadedDocument =
  | { kind: 'graph'; structure: Graph }
  | { kind: 'tree'; structure: BinaryTree }
  | { kind: 'heap'; structure: Heap }
  | { kind: 'btree'; structure: Btree }
  | { kind: 'trie'; structure: Trie }
  | { kind: 'huffman'; structure: Huffman }
  | { kind: 'union-find'; structure: UfForest }
  | { kind: 'segment-tree'; structure: SegmentTree }

export const documentLoaded = createAction<LoadedDocument>('document/loaded')

// the loaded structure if it is of `kind`, for that kind's reducer
export function loadedOf(loaded: LoadedDocument, kind: 'graph'): Graph | undefined
export function loadedOf(loaded: LoadedDocument, kind: 'tree'): BinaryTree | undefined
export function loadedOf(loaded: LoadedDocument, kind: 'heap'): Heap | undefined
export function loadedOf(loaded: LoadedDocument, kind: 'btree'): Btree | undefined
export function loadedOf(loaded: LoadedDocument, kind: 'trie'): Trie | undefined
export function loadedOf(loaded: LoadedDocument, kind: 'huffman'): Huffman | undefined
export function loadedOf(loaded: LoadedDocument, kind: 'union-find'): UfForest | undefined
export function loadedOf(loaded: LoadedDocument, kind: 'segment-tree'): SegmentTree | undefined
export function loadedOf(
  loaded: LoadedDocument,
  kind: LoadedDocument['kind'],
): LoadedDocument['structure'] | undefined {
  return loaded.kind === kind ? loaded.structure : undefined
}
