import { btreeSchema, isValidBtree, type Btree } from '@graphed/engine'

import { isNumber, isRecord, isString } from './checks'

// A B-tree in a link: its order, its root and each node as [id, keys,
// children]. No positions: the tree layout decides them.
type Row = [id: string, keys: number[], children: string[]]

export interface BtreeData {
  o: number
  r: string | null
  n: Row[]
}

const isNode = (row: unknown) =>
  Array.isArray(row) &&
  row.length === 3 &&
  isString(row[0]) &&
  Array.isArray(row[1]) &&
  row[1].every(isNumber) &&
  Array.isArray(row[2]) &&
  row[2].every(isString)

function isBtreeData(data: unknown): data is BtreeData {
  return (
    isRecord(data) &&
    isNumber(data['o']) &&
    (data['r'] === null || isString(data['r'])) &&
    Array.isArray(data['n']) &&
    data['n'].every(isNode)
  )
}

export const encodeBtree = (tree: Btree): BtreeData => ({
  o: tree.order,
  r: tree.root,
  n: tree.nodes.map((n): Row => [n.id, [...n.keys], [...n.children]]),
})

// Checks the shape, then the tree itself, held to every B-tree rule (a
// link never opens a tree Build couldn't make). null when either fails.
export function decodeBtree(data: unknown): Btree | null {
  if (!isBtreeData(data)) return null
  const tree = btreeSchema.safeParse({
    kind: 'btree',
    order: data.o,
    root: data.r,
    nodes: data.n.map(([id, keys, children]) => ({ id, keys, children })),
  })
  return tree.success && isValidBtree(tree.data) ? tree.data : null
}
