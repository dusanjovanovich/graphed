import { m } from '@/paraglide/messages.js'

// What the small number on a node means, said in the key: each algorithm
// that badges its nodes, and the structures whose nodes always carry one.

const order = m.badge_order
const byAlgorithm: Record<string, () => string> = {
  bfs: m.badge_distance,
  dijkstra: m.badge_shortest,
  prim: m.badge_cheapest,
  dfs: order,
  topo: m.badge_place,
  preorder: order,
  inorder: order,
  postorder: order,
  levelorder: order,
  'avl-insert': m.badge_balance,
  'avl-delete': m.badge_balance,
  'trie-prefix': m.badge_words,
}
const byStructure: Record<string, () => string> = {
  huffman: m.badge_count,
  'union-find': m.badge_rank,
  'segment-tree': m.badge_range,
}

// the algorithms named above, for the test that they all exist
export const badgedAlgorithms = Object.keys(byAlgorithm)

export const badgeMeaning = (algorithm: string, structure: string): string | undefined =>
  (byAlgorithm[algorithm] ?? byStructure[structure])?.()
