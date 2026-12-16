import type { ReactNode } from 'react'

import { GraphCanvas } from '@graphed/viz'
import {
  useCurrentNode,
  toBadges,
  toVizRoles,
  useCanvasMenu,
  usePhoneViewport,
} from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectGraph } from '@/store/document'

import { runEdgeLabel, withRole } from '../role-names'
import { usePlayer } from '../use-player'
import { RunContextMenu } from './run-context-menu'

// The graph as the player shows it: read-only, with the current step's
// roles and badges.
export function GraphRunCanvas({ fitTop, children }: { fitTop: number; children: ReactNode }) {
  const graph = useAppSelector(selectGraph)
  const { step } = usePlayer()
  const menu = useCanvasMenu()
  const viewport = usePhoneViewport({ fitTop })
  const follow = useCurrentNode(step?.roles)
  return (
    <GraphCanvas
      graph={graph}
      label={m.canvas_label()}
      nodeLabel={withRole((label, degree) => m.canvas_node({ label, degree }))}
      edgeLabel={runEdgeLabel}
      roles={toVizRoles(step?.roles)}
      badges={toBadges(step?.annotations)}
      // view-only, but for its context menu
      handlers={{ onContextMenu: menu.open }}
      viewport={viewport}
      follow={follow}
    >
      {children}
      <RunContextMenu menu={menu.menu} onClose={menu.close} />
    </GraphCanvas>
  )
}
