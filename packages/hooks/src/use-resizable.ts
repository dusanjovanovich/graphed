import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'

import { usePointerDrag } from './use-pointer-drag'

export interface ResizableOptions {
  // the current size in px (controlled)
  size: number
  onSize: (size: number) => void
  min: number
  max: number
  // double-click on the handle goes back to this
  initial: number
  // which edge of the resized element the handle is on: `start` for a pane
  // on the right (dragging left makes it wider), `end` for one on the left
  edge?: 'start' | 'end' | undefined
  // arrow-key step in px
  step?: number | undefined
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

// A drag handle that resizes something sideways, as a focusable separator
// (WAI-ARIA window splitter): drag it, or focus it and use ← → (Home and
// End for the limits); double-click resets. Spread the returned props on
// the handle element.
export function useResizable({
  size,
  onSize,
  min,
  max,
  initial,
  edge = 'start',
  step = 16,
}: ResizableOptions) {
  const sign = edge === 'start' ? -1 : 1
  const drag = usePointerDrag<{ x: number; size: number }>({
    threshold: 0,
    onMove: (from, event) => onSize(clamp(from.size + sign * (event.clientX - from.x), min, max)),
    // a drag the browser took away leaves the size as it was
    onCancel: (from) => onSize(from.size),
  })
  return {
    role: 'separator' as const,
    tabIndex: 0,
    'aria-orientation': 'vertical' as const,
    'aria-valuenow': Math.round(size),
    'aria-valuemin': min,
    'aria-valuemax': max,
    onPointerDown: (event: ReactPointerEvent) => drag.start(event, { x: event.clientX, size }),
    onDoubleClick: () => onSize(initial),
    onKeyDown: (event: KeyboardEvent) => {
      const next =
        event.key === 'ArrowLeft'
          ? size - sign * step
          : event.key === 'ArrowRight'
            ? size + sign * step
            : event.key === 'Home'
              ? min
              : event.key === 'End'
                ? max
                : null
      if (next === null) return
      event.preventDefault()
      onSize(clamp(next, min, max))
    },
  }
}
