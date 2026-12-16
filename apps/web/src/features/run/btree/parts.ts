import { createBtreeView } from '@graphed/engine'
import { btreeNodeLabel, btreeToViz } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { selectBtree } from '@/store/btree'

import type { RunParts } from '../run-parts'
import { treeRunCanvas } from '../tree-run-canvas'
import { KeysField } from '../tree/keys-field'
import { UseBtreeButton } from './use-btree-button'

// The B-tree's Run parts. A B-tree is always valid, so the one thing that
// stops a run is an empty tree: Build or an example is the way out.
export const btreeRun: RunParts = {
  texts: {
    openBuild: m.run_openBuildTree,
    example: m.run_useExampleTree,
    blocked: m.state_blockedBtree,
  },
  Canvas: treeRunCanvas({
    kind: 'btree',
    select: selectBtree,
    toViz: (structure) => btreeToViz(createBtreeView(structure)),
    nodeLabel: btreeNodeLabel,
    label: m.btreeCanvas_label,
  }),
  widgets: { keys: KeysField },
  fixes: {},
  ResultAction: UseBtreeButton,
  nodeShape: 'square',
}
