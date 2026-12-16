import type { ComponentType, ReactNode } from 'react'

import { GraphCanvas, type NodeLabelFn, type VizGraphData } from '@graphed/viz'
import { useCurrentNode, toBadges, toVizRoles, usePhoneViewport } from '@/features/canvas'
import type { RootState } from '@/store'

import { withRole } from './role-names'
import { usePlayer } from './use-player'
import { useShownStructure } from './use-shown-structure'

type RunCanvas = ComponentType<{ fitTop: number; children: ReactNode }>

// A tree-shaped structure's Run canvas: the structure as it is at the
// step on screen (a split, a merge or an insert changes its nodes), laid
// out top-down, with the step's roles and badges. Each structure gives its
// own pieces: its kind and document, how it's drawn, and its names.
export function treeRunCanvas<S extends { kind: string }>(look: {
  kind: S['kind']
  select: (state: RootState) => S
  toViz: (structure: S) => VizGraphData
  nodeLabel: NodeLabelFn
  label: () => string
}): RunCanvas {
  const nodeLabel = withRole(look.nodeLabel)
  return function TreeRunCanvas({ fitTop, children }) {
    const { step } = usePlayer()
    const shown = useShownStructure(look.kind, look.select)
    const viewport = usePhoneViewport({ fitTop })
    const follow = useCurrentNode(step?.roles)
    return (
      <GraphCanvas
        graph={look.toViz(shown)}
        layout="tree"
        label={look.label()}
        nodeLabel={nodeLabel}
        roles={toVizRoles(step?.roles)}
        badges={toBadges(step?.annotations)}
        viewport={viewport}
        follow={follow}
      >
        {children}
      </GraphCanvas>
    )
  }
}
