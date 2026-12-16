import { branchOf, type NodeColor, type TreeView } from '@graphed/engine'
import type { VizGraphData, VizTone } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'
import { nodeCache } from './node-cache'

// One viz node per node, key and colour, kept across versions of the
// tree (through the shared node cache), so the canvas sees an edit (or a
// step that changed the tree) as the same tree moving, not a new one to
// frame again.
const cached = nodeCache()
const vizNode = (id: string, key: number, tone: NodeColor | undefined) =>
  cached(`${id} ${key} ${tone ?? ''}`, () =>
    tone ? { id, label: String(key), tone } : { id, label: String(key) },
  )

// A tree as viz draws it: nodes in level order, labelled by key and toned
// by colour, and each
// branch from parent to child with its slot (0 left, 1 right), so the tree
// layout keeps a lone child on its side.
export function treeToViz(view: TreeView): VizGraphData {
  const nodes = view.nodes()
  return {
    directed: false,
    nodes: nodes.map((id) => vizNode(id, view.key(id), view.color(id))),
    edges: nodes.flatMap((parent) =>
      (['left', 'right'] as const).flatMap((side, slot) => {
        const child = view.child(parent, side)
        return child === null ? [] : [{ id: branchOf(child), source: parent, target: child, slot }]
      }),
    ),
  }
}

// a tree node's accessible name: its key, and its colour if it has one
export const treeNodeLabel = (label: string, _degree: number, tone: VizTone | undefined) =>
  tone === 'red'
    ? m.treeCanvas_nodeRed({ key: label })
    : tone === 'black'
      ? m.treeCanvas_nodeBlack({ key: label })
      : m.treeCanvas_node({ key: label })
