import type { Point } from '@graphed/viz'
import type { StructureKind } from '@/routing'
import type { LoadedDocument } from '@/store/document'
import type { OptionValue } from '@/store/player'

import { isNumber, isRecord, isString } from './checks'
import { decodeGraph, encodeGraph } from './graph-payload'
import { decodeBtree, encodeBtree } from './btree-payload'
import { decodeHeap, encodeHeap } from './heap-payload'
import { decodeHuffman, encodeHuffman } from './huffman-payload'
import { decodeTree, encodeTree } from './tree-payload'
import { decodeSegmentTree, encodeSegmentTree } from './segment-tree-payload'
import { decodeTrie, encodeTrie } from './trie-payload'
import { decodeUnionFind, encodeUnionFind } from './union-find-payload'

// What a share link or an exported file holds: a structure, where its
// nodes are (for those whose layout is the user's), and, when shared from
// Run, the algorithm, its options and the step.
export interface Shared {
  document: LoadedDocument
  positions: ReadonlyMap<string, Point>
  run?: SharedRun | undefined
}

export interface SharedRun {
  algorithm: string
  options: Record<string, OptionValue>
  // into the whole trace
  step: number
}

// The payload is compact, because it ends up in a URL: the structure's
// kind, its own data, and the run (version 2; version 1 held graphs only
// and never left this machine). A change of shape means a new version,
// and the decoder keeps reading the old ones.
export interface Payload {
  k: StructureKind
  d: unknown
  r?: { a: string; o: Record<string, OptionValue>; s: number }
}

// How each structure is written into a payload, and read back (null when
// it doesn't check out). A new structure can't be shared until it has both.
function encode({ kind, structure }: LoadedDocument, positions: ReadonlyMap<string, Point>) {
  switch (kind) {
    case 'graph':
      return encodeGraph(structure, positions)
    case 'tree':
      return encodeTree(structure)
    case 'heap':
      return encodeHeap(structure)
    case 'btree':
      return encodeBtree(structure)
    case 'trie':
      return encodeTrie(structure)
    case 'huffman':
      return encodeHuffman(structure)
    case 'union-find':
      return encodeUnionFind(structure)
    case 'segment-tree':
      return encodeSegmentTree(structure)
  }
}

type Decoded = { document: LoadedDocument; positions: ReadonlyMap<string, Point> } | null

const decoders: Record<StructureKind, (data: unknown) => Decoded> = {
  graph(data) {
    const decoded = decodeGraph(data)
    return (
      decoded && {
        document: { kind: 'graph', structure: decoded.structure },
        positions: decoded.positions,
      }
    )
  },
  tree(data) {
    const tree = decodeTree(data)
    return tree && { document: { kind: 'tree', structure: tree }, positions: new Map() }
  },
  heap(data) {
    const heap = decodeHeap(data)
    return heap && { document: { kind: 'heap', structure: heap }, positions: new Map() }
  },
  btree(data) {
    const tree = decodeBtree(data)
    return tree && { document: { kind: 'btree', structure: tree }, positions: new Map() }
  },
  trie(data) {
    const trie = decodeTrie(data)
    return trie && { document: { kind: 'trie', structure: trie }, positions: new Map() }
  },
  huffman(data) {
    const model = decodeHuffman(data)
    return model && { document: { kind: 'huffman', structure: model }, positions: new Map() }
  },
  'union-find'(data) {
    const uf = decodeUnionFind(data)
    return uf && { document: { kind: 'union-find', structure: uf }, positions: new Map() }
  },
  'segment-tree'(data) {
    const tree = decodeSegmentTree(data)
    return tree && { document: { kind: 'segment-tree', structure: tree }, positions: new Map() }
  },
}

const isOption = (v: unknown) => isString(v) || isNumber(v) || typeof v === 'boolean'

const isRun = (r: unknown): r is Payload['r'] =>
  r === undefined ||
  (isRecord(r) &&
    isString(r['a']) &&
    /^[a-z][\w-]*$/.test(r['a']) &&
    isRecord(r['o']) &&
    Object.values(r['o']).every(isOption) &&
    Number.isSafeInteger(r['s']) &&
    Number(r['s']) >= 0)

const isKind = (k: unknown): k is StructureKind => isString(k) && Object.hasOwn(decoders, k)

export function toPayload({ document, positions, run }: Shared): Payload {
  return {
    k: document.kind,
    d: encode(document, positions),
    ...(run && { r: { a: run.algorithm, o: run.options, s: run.step } }),
  }
}

// Reads a payload: the shape, then the structure with its schema. null
// when anything fails.
export function fromPayload(data: unknown): Shared | null {
  if (!isRecord(data)) return null
  const r = data['r']
  if (!isRun(r)) return null
  const kind = data['k']
  if (!isKind(kind)) return null
  const decoded = decodeSafely(kind, data['d'])
  if (!decoded) return null
  return { ...decoded, ...(r && { run: { algorithm: r.a, options: r.o, step: r.s } }) }
}

// A decoder checks its data against the structure's rules; should one
// still throw on data no test thought of, the link is refused, not the page.
function decodeSafely(kind: StructureKind, data: unknown) {
  try {
    return decoders[kind](data)
  } catch {
    return null
  }
}
