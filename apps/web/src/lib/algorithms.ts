import type { AnyAlgorithm } from '@graphed/engine'

// Each structure's algorithms, loaded on their own: Run and Learn load the
// structure they show (their route loaders), the palette and a share link
// the one they need, so one structure's pages don't carry another's
// algorithms. Once loaded, they are read synchronously. Keyed by structure
// kind; algorithms.test.ts keeps the keys equal to the engine's kinds.
const sources: Readonly<Record<string, () => Promise<readonly AnyAlgorithm[]>>> = {
  graph: () => import('@graphed/engine/algorithms/graph').then((m) => m.graphAlgorithms),
  tree: () => import('@graphed/engine/algorithms/tree').then((m) => m.treeAlgorithms),
  heap: () => import('@graphed/engine/algorithms/heap').then((m) => m.heapAlgorithms),
  btree: () => import('@graphed/engine/algorithms/btree').then((m) => m.btreeAlgorithms),
  trie: () => import('@graphed/engine/algorithms/trie').then((m) => m.trieAlgorithms),
  huffman: () => import('@graphed/engine/algorithms/huffman').then((m) => m.huffmanAlgorithms),
  'union-find': () =>
    import('@graphed/engine/algorithms/union-find').then((m) => m.unionFindAlgorithms),
  'segment-tree': () =>
    import('@graphed/engine/algorithms/segment-tree').then((m) => m.segmentTreeAlgorithms),
}

export const algorithmKinds = Object.keys(sources)

const loaded = new Map<string, readonly AnyAlgorithm[]>()
const loading = new Map<string, Promise<readonly AnyAlgorithm[]>>()

// a failed load is forgotten, so the next navigation tries again
export function loadAlgorithms(kind: string): Promise<readonly AnyAlgorithm[]> {
  const source = sources[kind]
  if (!source) return Promise.resolve([])
  let pending = loading.get(kind)
  if (!pending) {
    pending = source().then(
      (algorithms) => {
        loaded.set(kind, algorithms)
        return algorithms
      },
      (error: unknown) => {
        loading.delete(kind)
        throw error
      },
    )
    loading.set(kind, pending)
  }
  return pending
}

export const loadAllAlgorithms = () =>
  Promise.all(algorithmKinds.map(loadAlgorithms)).then(() => undefined)

// a structure's algorithms, in picker order: none until they've loaded
export const algorithmsFor = (kind: string): readonly AnyAlgorithm[] => loaded.get(kind) ?? []

// an algorithm by id, among those loaded
export function findAlgorithm(id: string): AnyAlgorithm | undefined {
  for (const list of loaded.values()) {
    const found = list.find((algorithm) => algorithm.id === id)
    if (found) return found
  }
  return undefined
}
