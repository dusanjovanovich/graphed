import type { ReactNode } from 'react'

// A canvas over its array strip: the canvas takes the height the strip
// leaves, so the strip never moves.
export function CanvasWithStrip({ canvas, strip }: { canvas: ReactNode; strip: ReactNode }) {
  return (
    <div className="flex size-full flex-col">
      <div className="relative min-h-0 flex-1">{canvas}</div>
      {strip}
    </div>
  )
}
