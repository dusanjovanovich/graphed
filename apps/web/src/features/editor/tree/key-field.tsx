import type { TreeNodeId } from '@graphed/engine'
import { useCanvas, useNodePosition } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'

import { CanvasField } from '../canvas-field'
import { useKeyDraft } from './use-key-draft'

// An input placed over a tree node to change its key in place. It follows
// the node while it moves into place (a child just added).
export function KeyField({ id, onDone }: { id: TreeNodeId; onDone: () => void }) {
  const canvas = useCanvas()
  const draft = useKeyDraft(id)
  const at = useNodePosition(id)
  if (at === null) return null
  const [x = 0, y = 0] = at.split(' ').map(Number)
  return (
    <CanvasField
      draft={draft}
      label={m.treeCanvas_key({ key: draft.current })}
      at={canvas.toCanvasPoint({ x, y })}
      placement="center"
      className="w-16 font-mono"
      onDone={onDone}
    />
  )
}
