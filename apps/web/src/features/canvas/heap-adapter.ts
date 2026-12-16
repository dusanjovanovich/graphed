import { linkOf, type HeapView } from '@graphed/engine'
import type { ArrayStripItem, VizGraphData } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'
import { nodeCache } from './node-cache'

// One viz node per item and key, kept across versions of the heap (through
// the shared node cache), so the canvas sees a swap as two nodes moving,
// not a new heap to frame again.
const cached = nodeCache()
const vizNode = (id: string, key: number) =>
  cached(`${id} ${key}`, () => ({ id, label: String(key) }))

// A heap's tree as viz draws it: the items in the heap part, in array
// order, labelled by key, and the link above each but the root with its
// slot among its parent's children. The arity centres parents over them.
export function heapToViz(view: HeapView): VizGraphData {
  const items = view.items().slice(0, view.size)
  return {
    directed: false,
    arity: view.arity,
    nodes: items.map((id) => vizNode(id, view.key(id))),
    edges: items.slice(1).map((id, i) => ({
      id: linkOf(id),
      source: view.parent(id)!,
      target: id,
      slot: i % view.arity,
    })),
  }
}

// the whole array, for the strip under the tree
export const heapItems = (view: HeapView): ArrayStripItem[] =>
  view.items().map((id) => ({ id, label: String(view.key(id)) }))

// an item's accessible name on the canvas
export const heapNodeLabel = (label: string) => m.heapCanvas_node({ key: label })

// an item's accessible name in the array
export const heapCellLabel = (label: string, index: number) =>
  m.heapCanvas_cell({ key: label, index })
