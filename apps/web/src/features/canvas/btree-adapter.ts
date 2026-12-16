import { btreeLinkOf, type BtreeView } from '@graphed/engine'
import type { VizGraphData } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'
import { nodeCache } from './node-cache'

type VizNode = VizGraphData['nodes'][number]

// One viz node per node and keys, kept across versions of the tree, so the
// canvas sees a split as one node moving and another appearing, not a new
// tree to frame again.
// It uses the shared node cache.
const cached = nodeCache()
function vizNode(view: BtreeView, id: ReturnType<BtreeView['nodes']>[number]): VizNode {
  const label = view.label(id)
  return cached(`${id} ${label}`, () => ({ id, label, keys: view.keys(id).map(String) }))
}

// A B-tree as viz draws it: each node a row of its keys, in level order,
// and the link above each but the root leaving from the gap its child's
// index names. The order centres parents over their children.
export function btreeToViz(view: BtreeView): VizGraphData {
  const nodes = view.nodes()
  return {
    directed: false,
    arity: view.order,
    nodes: nodes.map((id) => vizNode(view, id)),
    edges: nodes.flatMap((id) => {
      const parent = view.parent(id)
      return parent === null
        ? []
        : [{ id: btreeLinkOf(id), source: parent, target: id, slot: view.childIndex(id) }]
    }),
  }
}

// a node's accessible name on the canvas: its keys
export const btreeNodeLabel = (label: string) => m.btreeCanvas_node({ keys: label })
