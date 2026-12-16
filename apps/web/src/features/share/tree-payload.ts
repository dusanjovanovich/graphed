import { treeSchema, type BinaryTree } from '@graphed/engine'

import { isNumber, isRecord, isString } from './checks'

// A tree in a link: the root and each node as [id, key, left, right], with
// 'r' or 'b' after them when the node has a colour. No positions: the tree
// layout decides them.
type Row =
  | [id: string, key: number, left: string | null, right: string | null]
  | [id: string, key: number, left: string | null, right: string | null, color: 'r' | 'b']

export interface TreeData {
  r: string | null
  n: Row[]
}

const isChild = (v: unknown) => v === null || isString(v)

const isNode = (row: unknown) =>
  Array.isArray(row) &&
  (row.length === 4 || (row.length === 5 && (row[4] === 'r' || row[4] === 'b'))) &&
  isString(row[0]) &&
  isNumber(row[1]) &&
  isChild(row[2]) &&
  isChild(row[3])

function isTreeData(data: unknown): data is TreeData {
  return isRecord(data) && isChild(data['r']) && Array.isArray(data['n']) && data['n'].every(isNode)
}

export const encodeTree = (tree: BinaryTree): TreeData => ({
  r: tree.root,
  n: tree.nodes.map((n): Row =>
    n.color
      ? [n.id, n.key, n.left, n.right, n.color === 'red' ? 'r' : 'b']
      : [n.id, n.key, n.left, n.right],
  ),
})

// Checks the shape, then the tree itself (one tree, keys in range). null
// when either fails.
export function decodeTree(data: unknown): BinaryTree | null {
  if (!isTreeData(data)) return null
  const tree = treeSchema.safeParse({
    kind: 'tree',
    root: data.r,
    nodes: data.n.map(([id, key, left, right, color]) => ({
      id,
      key,
      left,
      right,
      ...(color && { color: color === 'r' ? 'red' : 'black' }),
    })),
  })
  return tree.success ? tree.data : null
}
