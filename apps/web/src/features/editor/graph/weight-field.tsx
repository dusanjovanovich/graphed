import type { EdgeId } from '@graphed/engine'
import { useCanvas, useEdgeMidpoint } from '@graphed/viz'
import { useAppSelector } from '@/store'
import { selectEdgeLabel } from '@/store/document'
import { m } from '@/paraglide/messages.js'

import { CanvasField } from '../canvas-field'
import { useWeightDraft } from './use-weight-draft'

// An input placed over an edge's weight to change it in place, following
// the edge while the layout moves it.
export function WeightField({ id, onDone }: { id: EdgeId; onDone: () => void }) {
  const canvas = useCanvas()
  const draft = useWeightDraft(id)
  const name = useAppSelector((state) => selectEdgeLabel(state, id))
  const midpoint = useEdgeMidpoint(id)
  if (midpoint === null) return null
  const [x = 0, y = 0] = midpoint.split(' ').map(Number)
  return (
    <CanvasField
      draft={draft}
      label={m.canvas_editWeight({ edge: name })}
      at={canvas.toCanvasPoint({ x, y })}
      placement="center"
      inputMode="decimal"
      className="w-20 font-mono"
      onDone={onDone}
    />
  )
}
