import type { ReactNode } from 'react'

import { createUnionFindView } from '@graphed/engine'
import { GraphCanvas } from '@graphed/viz'
import {
  useCurrentNode,
  toBadges,
  toVizRoles,
  unionFindNodeLabel,
  unionFindRanks,
  unionFindToViz,
  usePhoneViewport,
} from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { selectUnionFind } from '@/store/union-find'

import { withRole } from '../role-names'
import { usePlayer } from '../use-player'
import { useShownStructure } from '../use-shown-structure'

// The forest as the player shows it: as it is at the step on screen (a
// union hangs one tree under another; compression re-points an element,
// which glides to its new parent), with the roots' ranks and the step's
// roles and badges.
export function UnionFindRunCanvas({ fitTop, children }: { fitTop: number; children: ReactNode }) {
  const { step } = usePlayer()
  const shown = useShownStructure('union-find', selectUnionFind)
  const view = createUnionFindView(shown)
  const viewport = usePhoneViewport({ fitTop })
  const follow = useCurrentNode(step?.roles)
  return (
    <GraphCanvas
      graph={unionFindToViz(view)}
      layout="tree"
      label={m.unionFindCanvas_label()}
      nodeLabel={withRole(unionFindNodeLabel)}
      roles={toVizRoles(step?.roles)}
      badges={{ ...unionFindRanks(view), ...toBadges(step?.annotations) }}
      viewport={viewport}
      follow={follow}
    >
      {children}
    </GraphCanvas>
  )
}
