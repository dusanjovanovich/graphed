import { createTreeView } from '@graphed/engine'
import { treeNodeLabel, treeToViz } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { rebalanced, selectTree } from '@/store/tree'

import type { RunParts } from '../run-parts'
import { treeRunCanvas } from '../tree-run-canvas'
import { KeysField } from './keys-field'
import { UseTreeButton } from './use-tree-button'

// a tree snapshot with a coloured node in it
const colored = (structure: unknown) =>
  typeof structure === 'object' &&
  structure !== null &&
  'nodes' in structure &&
  Array.isArray(structure.nodes) &&
  structure.nodes.some(
    (node: unknown) => typeof node === 'object' && node !== null && 'color' in node,
  )

// The tree's Run parts. A root and search order have no one-click fix (an
// example or Build is the way out); balance and colours do: the tree is
// rebuilt from its keys.
export const treeRun: RunParts = {
  texts: {
    openBuild: m.run_openBuildTree,
    example: m.run_useExampleTree,
    blocked: m.state_blockedTree,
  },
  Canvas: treeRunCanvas({
    kind: 'tree',
    select: selectTree,
    toViz: (structure) => treeToViz(createTreeView(structure)),
    nodeLabel: treeNodeLabel,
    label: m.treeCanvas_label,
  }),
  widgets: { keys: KeysField },
  fixes: {
    tree_requires_avl: { label: m.run_fixAvl, action: () => rebalanced('avl') },
    tree_requires_redBlack: { label: m.run_fixRedBlack, action: () => rebalanced('redBlack') },
  },
  ResultAction: UseTreeButton,
  tones: (trace) => (trace.steps.some((step) => colored(step.structure)) ? ['red', 'black'] : []),
}
