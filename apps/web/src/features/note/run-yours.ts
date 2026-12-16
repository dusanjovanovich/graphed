import { m } from '@/paraglide/messages.js'
import type { StructureKind } from '@/routing'

// The label of the button that opens Run on what the reader has built, named
// for each structure's own thing (graph, tree, values...).
export const runYours: Record<StructureKind, () => string> = {
  graph: m.learn_runYours,
  tree: m.learn_runYoursTree,
  heap: m.learn_runYoursHeap,
  btree: m.learn_runYoursTree,
  trie: m.learn_runYoursTrie,
  huffman: m.learn_runYoursHuffman,
  'union-find': m.learn_runYoursForest,
  'segment-tree': m.learn_runYoursValues,
}
