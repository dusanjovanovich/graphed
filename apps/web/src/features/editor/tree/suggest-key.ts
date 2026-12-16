import type { Side, TreeNodeId, TreeView } from '@graphed/engine'

// A key for a new child that keeps a search tree a search tree where it
// can: in-order, the child lands right before its parent (left) or right
// after it (right), so it takes a whole number between the parent and the
// key next to it. With no room, one step past the parent.
export function suggestKey(view: TreeView, parent: TreeNodeId, side: Side): number {
  const order: number[] = []
  const walk = (id: TreeNodeId | null): void => {
    if (id === null) return
    walk(view.child(id, 'left'))
    order.push(view.key(id))
    walk(view.child(id, 'right'))
  }
  walk(view.root)
  const key = view.key(parent)
  // the key on the other side of the new slot, in order (around the parent)
  const at = order.indexOf(key)
  const neighbour = side === 'left' ? order[at - 1] : order[at + 1]
  const step = side === 'left' ? -1 : 1
  if (neighbour === undefined) return key + step * 10
  const between = Math.trunc((key + neighbour) / 2)
  return between !== key && between !== neighbour ? between : key + step
}
