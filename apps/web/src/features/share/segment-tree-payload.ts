import { segmentTreeSchema, type SegmentTree } from '@graphed/engine'

import { isNumber, isString } from './checks'

// A segment tree in a link: what its nodes hold and its values. The tree
// is worked out again.
export interface SegmentTreeData {
  a: string
  v: number[]
}

const isSegmentTreeData = (data: unknown): data is SegmentTreeData =>
  typeof data === 'object' &&
  data !== null &&
  'a' in data &&
  'v' in data &&
  isString(data.a) &&
  Array.isArray(data.v) &&
  data.v.every(isNumber)

export const encodeSegmentTree = (tree: SegmentTree): SegmentTreeData => ({
  a: tree.aggregate,
  v: [...tree.values],
})

// Checks the shape, then the tree (sum, min or max; 1–16 values within
// ±999). null when either fails.
export function decodeSegmentTree(data: unknown): SegmentTree | null {
  if (!isSegmentTreeData(data)) return null
  const tree = segmentTreeSchema.safeParse({
    kind: 'segment-tree',
    aggregate: data.a,
    values: data.v,
  })
  return tree.success ? tree.data : null
}
