import type { NodeId } from '@graphed/engine'
import { NODE_RADIUS, useCanvas, useNodePosition } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'

import { CanvasField } from '../canvas-field'
import { useLabelDraft } from './use-label-draft'

// An input placed under a node to rename it in place. It follows the node
// while the layout moves it (a node just added).
export function RenameField({ id, onDone }: { id: NodeId; onDone: () => void }) {
  const canvas = useCanvas()
  const draft = useLabelDraft(id)
  const position = useNodePosition(id)
  if (position === null) return null
  const [x = 0, y = 0] = position.split(' ').map(Number)
  const at = canvas.toCanvasPoint({ x, y })
  return (
    <CanvasField
      draft={draft}
      label={m.canvas_rename({ label: draft.current })}
      at={{ x: at.x, y: at.y + NODE_RADIUS + 8 }}
      placement="below"
      className="w-28"
      onDone={onDone}
    />
  )
}
