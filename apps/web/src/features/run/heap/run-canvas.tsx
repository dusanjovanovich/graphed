import type { ReactNode } from 'react'

import { createHeapView } from '@graphed/engine'
import { ArrayStrip, GraphCanvas } from '@graphed/viz'
import {
  CanvasWithStrip,
  useCurrentNode,
  heapCellLabel,
  heapItems,
  heapNodeLabel,
  heapToViz,
  toBadges,
  toVizRoles,
  usePhoneViewport,
} from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { selectHeap } from '@/store/heap'

import { withRole } from '../role-names'
import { usePlayer } from '../use-player'
import { useShownStructure } from '../use-shown-structure'

// The heap as the player shows it: its tree and its array as they are at
// the step on screen, with the step's roles in both. A swap moves both
// items; heap sort's sorted keys leave the tree and stay in the array.
export function HeapRunCanvas({ fitTop, children }: { fitTop: number; children: ReactNode }) {
  const { step } = usePlayer()
  const shown = useShownStructure('heap', selectHeap)
  const view = createHeapView(shown)
  const roles = toVizRoles(step?.roles)
  const viewport = usePhoneViewport({ fitTop })
  const follow = useCurrentNode(step?.roles)
  return (
    <CanvasWithStrip
      canvas={
        <GraphCanvas
          graph={heapToViz(view)}
          layout="tree"
          label={m.heapCanvas_label()}
          nodeLabel={withRole(heapNodeLabel)}
          roles={roles}
          badges={toBadges(step?.annotations)}
          viewport={viewport}
          follow={follow}
        >
          {children}
        </GraphCanvas>
      }
      strip={
        <ArrayStrip
          items={heapItems(view)}
          size={view.size}
          roles={roles}
          label={m.heapCanvas_array()}
          cellLabel={heapCellLabel}
          className="border-t border-border-subtle bg-surface-1 p-2"
        />
      }
    />
  )
}
