import { segLinkOf, type SegmentTreeView } from '@graphed/engine'
import type { ArrayStripItem, VizGraphData } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'
import { nodeCache } from './node-cache'

// Viz nodes kept across versions of the tree, so an update reads as the
// same nodes changing, not a new tree.
const vizNode = nodeCache()

// A segment tree as viz draws it: nodes in heap order, each labelled by
// its value as the step knows it (blank before a build reaches it) and
// named by its range, the halves in slots 0 and 1, the root centred over
// both.
export function segmentTreeToViz(view: SegmentTreeView): VizGraphData {
  const nodes = view.nodes()
  return {
    directed: false,
    arity: 2,
    nodes: nodes.map((id) => {
      const known = view.known(id)
      const label = known === undefined ? '' : String(known)
      const name = view.label(id)
      return vizNode(`${id} ${label} ${name}`, () => ({ id, label, name }))
    }),
    edges: nodes.flatMap((id) =>
      view
        .children(id)
        .map((child, slot) => ({ id: segLinkOf(child), source: id, target: child, slot })),
    ),
  }
}

// each node's range, as a badge
export const segmentRanges = (view: SegmentTreeView): Readonly<Record<string, string>> =>
  Object.fromEntries(view.nodes().map((id) => [id, view.label(id)]))

// the values, for the strip under the tree
export const segmentItems = (view: SegmentTreeView): ArrayStripItem[] =>
  view.items().map((id, i) => ({ id, label: String(view.valueAt(i)) }))

// a node's accessible name: its range
export const segmentNodeLabel = (range: string) => m.segmentTreeCanvas_node({ range })

// a value's accessible name in the array
export const segmentCellLabel = (label: string, index: number) =>
  m.segmentTreeCanvas_cell({ value: label, index })
