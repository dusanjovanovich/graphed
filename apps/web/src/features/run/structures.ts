import { kindParts } from '@/lib/kind-parts'
import type { StructureKind } from '@/routing'

import { graphRun } from './graph/parts'
import type { OptionWidget, RunParts } from './run-parts'

// Each structure's Run parts. The graph's come with the Run view; another
// structure's load the first time its Run shows (the route's loader waits
// for them), so the graph's Run page doesn't carry every structure's
// canvas and fields. One entry per structure, so a new one doesn't compile
// without its canvas.
const sources: Record<StructureKind, RunParts | (() => Promise<RunParts>)> = {
  graph: graphRun,
  tree: () => import('./tree/parts').then((parts) => parts.treeRun),
  heap: () => import('./heap/parts').then((parts) => parts.heapRun),
  btree: () => import('./btree/parts').then((parts) => parts.btreeRun),
  trie: () => import('./trie/parts').then((parts) => parts.trieRun),
  huffman: () => import('./huffman/parts').then((parts) => parts.huffmanRun),
  'union-find': () => import('./union-find/parts').then((parts) => parts.unionFindRun),
  'segment-tree': () => import('./segment-tree/parts').then((parts) => parts.segmentTreeRun),
}

const parts = kindParts(sources, 'Run parts')

// a failed load is forgotten, so the next navigation tries again
export const loadRunParts = parts.load

// the parts of the structure on screen, once the route has loaded them
export const runParts: (kind: StructureKind) => RunParts = parts.get

// One widget per option kind the structure's algorithms use (a test
// checks every kind has one).
export const widgetsFor = (kind: StructureKind): Readonly<Record<string, OptionWidget | null>> =>
  runParts(kind).widgets
