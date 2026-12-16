import type { ReactNode } from 'react'

import { createSegmentTreeView } from '@graphed/engine'
import { ArrayStrip, GraphCanvas } from '@graphed/viz'
import {
  CanvasWithStrip,
  useCurrentNode,
  segmentCellLabel,
  segmentItems,
  segmentNodeLabel,
  segmentRanges,
  segmentTreeToViz,
  toBadges,
  toVizRoles,
  usePhoneViewport,
} from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { selectSegmentTree } from '@/store/segment-tree'

import { withRole } from '../role-names'
import { usePlayer } from '../use-player'
import { useShownStructure } from '../use-shown-structure'

// The tree and its array as the player shows them at the step on screen:
// node values as the step knows them (a build fills them in, an update
// changes them up the path), each node's range as a badge, the step's
// roles on nodes and values.
export function SegmentTreeRunCanvas({
  fitTop,
  children,
}: {
  fitTop: number
  children: ReactNode
}) {
  const { step } = usePlayer()
  const shown = useShownStructure('segment-tree', selectSegmentTree)
  const view = createSegmentTreeView(shown)
  const roles = toVizRoles(step?.roles)
  const viewport = usePhoneViewport({ fitTop })
  const follow = useCurrentNode(step?.roles)
  return (
    <CanvasWithStrip
      canvas={
        <GraphCanvas
          graph={segmentTreeToViz(view)}
          layout="tree"
          label={m.segmentTreeCanvas_label()}
          nodeLabel={withRole(segmentNodeLabel)}
          roles={roles}
          badges={{ ...segmentRanges(view), ...toBadges(step?.annotations) }}
          viewport={viewport}
          follow={follow}
        >
          {children}
        </GraphCanvas>
      }
      strip={
        <ArrayStrip
          items={segmentItems(view)}
          roles={roles}
          label={m.segmentTreeCanvas_array()}
          cellLabel={segmentCellLabel}
          className="border-t border-border-subtle bg-surface-1 p-2"
        />
      }
    />
  )
}
