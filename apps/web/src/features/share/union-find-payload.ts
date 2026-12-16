import { unionFindSchema, type UfForest } from '@graphed/engine'

import { isNumber, isString } from './checks'

// A forest in a link: each element as [id, label], each parent as [child,
// parent], each rank above 0 as [root, rank]. No positions: the tree
// layout decides them.
export interface UnionFindData {
  e: [id: string, label: string][]
  p: [child: string, parent: string][]
  r: [root: string, rank: number][]
}

const pairsOf = (value: unknown, second: (v: unknown) => boolean) =>
  Array.isArray(value) &&
  value.every((row) => Array.isArray(row) && row.length === 2 && isString(row[0]) && second(row[1]))

const isUnionFindData = (data: unknown): data is UnionFindData =>
  typeof data === 'object' &&
  data !== null &&
  'e' in data &&
  'p' in data &&
  'r' in data &&
  pairsOf(data.e, isString) &&
  pairsOf(data.p, isString) &&
  pairsOf(data.r, isNumber)

export const encodeUnionFind = (uf: UfForest): UnionFindData => ({
  e: uf.elements.map((e) => [e.id, e.label]),
  p: uf.elements.flatMap((e) => (uf.parent[e.id] ? [[e.id, uf.parent[e.id]!]] : [])),
  r: uf.elements.flatMap((e) => ((uf.rank[e.id] ?? 0) > 0 ? [[e.id, uf.rank[e.id]!]] : [])),
})

// Checks the shape, then the forest itself (labels A–Z, parents that
// exist, every child ranked below its parent). null when either fails.
export function decodeUnionFind(data: unknown): UfForest | null {
  if (!isUnionFindData(data)) return null
  const uf = unionFindSchema.safeParse({
    kind: 'union-find',
    elements: data.e.map(([id, label]) => ({ id, label })),
    parent: Object.fromEntries(data.p),
    rank: Object.fromEntries(data.r),
  })
  return uf.success ? uf.data : null
}
