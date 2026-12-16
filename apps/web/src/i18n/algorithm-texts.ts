import { retryable } from '@/lib/retryable'
import { structureKinds, type StructureKind } from '@/routing'

import { registerEngineTexts } from './engine-text'

// Algorithm texts (names, pseudocode, step messages), one catalog per
// structure. Run and Learn load their structure's before they show (their
// route loaders), the palette every structure's when it opens, so the
// texts stay out of the initial JS and one structure's pages don't carry
// another's. architecture.test.ts keeps the list of who loads them.
type Catalog = { default: Readonly<Record<string, unknown>> }

const catalogs: Record<StructureKind, () => Promise<Catalog>> = {
  graph: () => import('@/paraglide/catalogs/algorithms-graph.js'),
  tree: () => import('@/paraglide/catalogs/algorithms-tree.js'),
  heap: () => import('@/paraglide/catalogs/algorithms-heap.js'),
  btree: () => import('@/paraglide/catalogs/algorithms-btree.js'),
  trie: () => import('@/paraglide/catalogs/algorithms-trie.js'),
  huffman: () => import('@/paraglide/catalogs/algorithms-huffman.js'),
  'union-find': () => import('@/paraglide/catalogs/algorithms-union-find.js'),
  'segment-tree': () => import('@/paraglide/catalogs/algorithms-segment-tree.js'),
}

// a failed load is forgotten, so the next navigation tries again
export const loadAlgorithmTexts = retryable((kind: StructureKind) =>
  catalogs[kind]().then((catalog) => registerEngineTexts(catalog.default)),
)

export const loadAllAlgorithmTexts = () =>
  Promise.all(structureKinds.map(loadAlgorithmTexts)).then(() => undefined)
