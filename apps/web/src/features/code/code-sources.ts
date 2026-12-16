import { createResource, useResource } from '@/lib/resource'
import type { CodeLanguage } from '@/store/preferences'

import type { HighlightedLine } from './token-kinds'

type Source = () => Promise<{ default: readonly HighlightedLine[] }>
export type Implementation = Exclude<CodeLanguage, 'pseudocode'>

// Each algorithm's TypeScript, Python and C++ versions, from the engine
// (where they are tested against the references), per structure kind: the
// engine exports each kind's code folder (`@graphed/engine/code/<kind>/*`).
// A new algorithm adds its lines here; a test checks every registered one
// has them. Each comes highlighted by the build (`?highlight`: its lines,
// their pseudocode ids and their tokens). Loaded when the Code tab or Learn
// first shows one: the build puts them all in one lazy chunk
// (code-listings, vite.config.ts).
const sources: Record<string, Record<Implementation, Source>> = {
  bfs: {
    typescript: () => import('@graphed/engine/code/graph/bfs.ts?highlight'),
    python: () => import('@graphed/engine/code/graph/bfs.py?highlight'),
    cpp: () => import('@graphed/engine/code/graph/bfs.cpp?highlight'),
  },
  dfs: {
    typescript: () => import('@graphed/engine/code/graph/dfs.ts?highlight'),
    python: () => import('@graphed/engine/code/graph/dfs.py?highlight'),
    cpp: () => import('@graphed/engine/code/graph/dfs.cpp?highlight'),
  },
  dijkstra: {
    typescript: () => import('@graphed/engine/code/graph/dijkstra.ts?highlight'),
    python: () => import('@graphed/engine/code/graph/dijkstra.py?highlight'),
    cpp: () => import('@graphed/engine/code/graph/dijkstra.cpp?highlight'),
  },
  topo: {
    typescript: () => import('@graphed/engine/code/graph/topo.ts?highlight'),
    python: () => import('@graphed/engine/code/graph/topo.py?highlight'),
    cpp: () => import('@graphed/engine/code/graph/topo.cpp?highlight'),
  },
  prim: {
    typescript: () => import('@graphed/engine/code/graph/prim.ts?highlight'),
    python: () => import('@graphed/engine/code/graph/prim.py?highlight'),
    cpp: () => import('@graphed/engine/code/graph/prim.cpp?highlight'),
  },
  kruskal: {
    typescript: () => import('@graphed/engine/code/graph/kruskal.ts?highlight'),
    python: () => import('@graphed/engine/code/graph/kruskal.py?highlight'),
    cpp: () => import('@graphed/engine/code/graph/kruskal.cpp?highlight'),
  },
  preorder: {
    typescript: () => import('@graphed/engine/code/tree/preorder.ts?highlight'),
    python: () => import('@graphed/engine/code/tree/preorder.py?highlight'),
    cpp: () => import('@graphed/engine/code/tree/preorder.cpp?highlight'),
  },
  inorder: {
    typescript: () => import('@graphed/engine/code/tree/inorder.ts?highlight'),
    python: () => import('@graphed/engine/code/tree/inorder.py?highlight'),
    cpp: () => import('@graphed/engine/code/tree/inorder.cpp?highlight'),
  },
  postorder: {
    typescript: () => import('@graphed/engine/code/tree/postorder.ts?highlight'),
    python: () => import('@graphed/engine/code/tree/postorder.py?highlight'),
    cpp: () => import('@graphed/engine/code/tree/postorder.cpp?highlight'),
  },
  levelorder: {
    typescript: () => import('@graphed/engine/code/tree/levelorder.ts?highlight'),
    python: () => import('@graphed/engine/code/tree/levelorder.py?highlight'),
    cpp: () => import('@graphed/engine/code/tree/levelorder.cpp?highlight'),
  },
  'bst-search': {
    typescript: () => import('@graphed/engine/code/tree/bst-search.ts?highlight'),
    python: () => import('@graphed/engine/code/tree/bst-search.py?highlight'),
    cpp: () => import('@graphed/engine/code/tree/bst-search.cpp?highlight'),
  },
  'bst-insert': {
    typescript: () => import('@graphed/engine/code/tree/bst-insert.ts?highlight'),
    python: () => import('@graphed/engine/code/tree/bst-insert.py?highlight'),
    cpp: () => import('@graphed/engine/code/tree/bst-insert.cpp?highlight'),
  },
  'bst-delete': {
    typescript: () => import('@graphed/engine/code/tree/bst-delete.ts?highlight'),
    python: () => import('@graphed/engine/code/tree/bst-delete.py?highlight'),
    cpp: () => import('@graphed/engine/code/tree/bst-delete.cpp?highlight'),
  },
  'avl-insert': {
    typescript: () => import('@graphed/engine/code/tree/avl-insert.ts?highlight'),
    python: () => import('@graphed/engine/code/tree/avl-insert.py?highlight'),
    cpp: () => import('@graphed/engine/code/tree/avl-insert.cpp?highlight'),
  },
  'avl-delete': {
    typescript: () => import('@graphed/engine/code/tree/avl-delete.ts?highlight'),
    python: () => import('@graphed/engine/code/tree/avl-delete.py?highlight'),
    cpp: () => import('@graphed/engine/code/tree/avl-delete.cpp?highlight'),
  },
  'rb-insert': {
    typescript: () => import('@graphed/engine/code/tree/rb-insert.ts?highlight'),
    python: () => import('@graphed/engine/code/tree/rb-insert.py?highlight'),
    cpp: () => import('@graphed/engine/code/tree/rb-insert.cpp?highlight'),
  },
  'rb-delete': {
    typescript: () => import('@graphed/engine/code/tree/rb-delete.ts?highlight'),
    python: () => import('@graphed/engine/code/tree/rb-delete.py?highlight'),
    cpp: () => import('@graphed/engine/code/tree/rb-delete.cpp?highlight'),
  },
  'heap-insert': {
    typescript: () => import('@graphed/engine/code/heap/heap-insert.ts?highlight'),
    python: () => import('@graphed/engine/code/heap/heap-insert.py?highlight'),
    cpp: () => import('@graphed/engine/code/heap/heap-insert.cpp?highlight'),
  },
  'heap-extract': {
    typescript: () => import('@graphed/engine/code/heap/heap-extract.ts?highlight'),
    python: () => import('@graphed/engine/code/heap/heap-extract.py?highlight'),
    cpp: () => import('@graphed/engine/code/heap/heap-extract.cpp?highlight'),
  },
  heapify: {
    typescript: () => import('@graphed/engine/code/heap/heapify.ts?highlight'),
    python: () => import('@graphed/engine/code/heap/heapify.py?highlight'),
    cpp: () => import('@graphed/engine/code/heap/heapify.cpp?highlight'),
  },
  'heap-sort': {
    typescript: () => import('@graphed/engine/code/heap/heap-sort.ts?highlight'),
    python: () => import('@graphed/engine/code/heap/heap-sort.py?highlight'),
    cpp: () => import('@graphed/engine/code/heap/heap-sort.cpp?highlight'),
  },
  'btree-search': {
    typescript: () => import('@graphed/engine/code/btree/btree-search.ts?highlight'),
    python: () => import('@graphed/engine/code/btree/btree-search.py?highlight'),
    cpp: () => import('@graphed/engine/code/btree/btree-search.cpp?highlight'),
  },
  'btree-insert': {
    typescript: () => import('@graphed/engine/code/btree/btree-insert.ts?highlight'),
    python: () => import('@graphed/engine/code/btree/btree-insert.py?highlight'),
    cpp: () => import('@graphed/engine/code/btree/btree-insert.cpp?highlight'),
  },
  'btree-delete': {
    typescript: () => import('@graphed/engine/code/btree/btree-delete.ts?highlight'),
    python: () => import('@graphed/engine/code/btree/btree-delete.py?highlight'),
    cpp: () => import('@graphed/engine/code/btree/btree-delete.cpp?highlight'),
  },
  'trie-search': {
    typescript: () => import('@graphed/engine/code/trie/trie-search.ts?highlight'),
    python: () => import('@graphed/engine/code/trie/trie-search.py?highlight'),
    cpp: () => import('@graphed/engine/code/trie/trie-search.cpp?highlight'),
  },
  'trie-insert': {
    typescript: () => import('@graphed/engine/code/trie/trie-insert.ts?highlight'),
    python: () => import('@graphed/engine/code/trie/trie-insert.py?highlight'),
    cpp: () => import('@graphed/engine/code/trie/trie-insert.cpp?highlight'),
  },
  'trie-prefix': {
    typescript: () => import('@graphed/engine/code/trie/trie-prefix.ts?highlight'),
    python: () => import('@graphed/engine/code/trie/trie-prefix.py?highlight'),
    cpp: () => import('@graphed/engine/code/trie/trie-prefix.cpp?highlight'),
  },
  'huffman-build': {
    typescript: () => import('@graphed/engine/code/huffman/huffman-build.ts?highlight'),
    python: () => import('@graphed/engine/code/huffman/huffman-build.py?highlight'),
    cpp: () => import('@graphed/engine/code/huffman/huffman-build.cpp?highlight'),
  },
  'huffman-encode': {
    typescript: () => import('@graphed/engine/code/huffman/huffman-encode.ts?highlight'),
    python: () => import('@graphed/engine/code/huffman/huffman-encode.py?highlight'),
    cpp: () => import('@graphed/engine/code/huffman/huffman-encode.cpp?highlight'),
  },
  'uf-union': {
    typescript: () => import('@graphed/engine/code/union-find/uf-union.ts?highlight'),
    python: () => import('@graphed/engine/code/union-find/uf-union.py?highlight'),
    cpp: () => import('@graphed/engine/code/union-find/uf-union.cpp?highlight'),
  },
  'uf-find': {
    typescript: () => import('@graphed/engine/code/union-find/uf-find.ts?highlight'),
    python: () => import('@graphed/engine/code/union-find/uf-find.py?highlight'),
    cpp: () => import('@graphed/engine/code/union-find/uf-find.cpp?highlight'),
  },
  'segtree-build': {
    typescript: () => import('@graphed/engine/code/segment-tree/segtree-build.ts?highlight'),
    python: () => import('@graphed/engine/code/segment-tree/segtree-build.py?highlight'),
    cpp: () => import('@graphed/engine/code/segment-tree/segtree-build.cpp?highlight'),
  },
  'segtree-query': {
    typescript: () => import('@graphed/engine/code/segment-tree/segtree-query.ts?highlight'),
    python: () => import('@graphed/engine/code/segment-tree/segtree-query.py?highlight'),
    cpp: () => import('@graphed/engine/code/segment-tree/segtree-query.cpp?highlight'),
  },
  'segtree-update': {
    typescript: () => import('@graphed/engine/code/segment-tree/segtree-update.ts?highlight'),
    python: () => import('@graphed/engine/code/segment-tree/segtree-update.py?highlight'),
    cpp: () => import('@graphed/engine/code/segment-tree/segtree-update.cpp?highlight'),
  },
}

export const hasCode = (algorithm: string) => algorithm in sources

// An algorithm's listing in a language. Read with useListing
// (CodeView); the Run and Learn loaders preload every language (one
// chunk holds every listing), so switching language reads them at once.
const listings = createResource(async (key) => {
  const [algorithm = '', language = ''] = key.split('.')
  const entry: Partial<Record<string, Source>> | undefined = sources[algorithm]
  const load = entry?.[language]
  return load ? (await load()).default : []
})

const implementations: readonly Implementation[] = ['typescript', 'python', 'cpp']

// the listing, read during render (CodeView); follows a failure loaded again
export const useListing = (algorithm: string, language: Implementation) =>
  useResource(listings, `${algorithm}.${language}`)
// loads a listing that failed again ("Try again")
export const retryListing = (algorithm: string, language: Implementation) =>
  listings.retry(`${algorithm}.${language}`)
export const preloadListings = (algorithm: string) =>
  Promise.all(implementations.map((language) => listings.preload(`${algorithm}.${language}`)))
