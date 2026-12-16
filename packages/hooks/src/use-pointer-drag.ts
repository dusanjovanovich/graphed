import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from 'react'

import { useLatest } from './use-latest'

export interface PointerDragOptions<P> {
  // movement in px below which the gesture counts as a click
  threshold?: number | undefined
  // called on every move once the threshold is passed
  onMove?: ((payload: P, event: PointerEvent) => void) | undefined
  // called on release; `moved` tells a drag from a click
  onEnd?: ((payload: P, event: PointerEvent, moved: boolean) => void) | undefined
  // called when the browser takes the pointer away (a scroll, a system
  // swipe), so the drag can be undone; without it a cancel ends like a release
  onCancel?: ((payload: P, event: PointerEvent) => void) | undefined
}

export interface PointerDrag<P> {
  // call from onPointerDown with whatever the drag is about
  start(event: ReactPointerEvent, payload: P): void
  // true once right after a drag ended. A drag ends with a click on the
  // common ancestor of where it started and stopped; check this in click
  // handlers to ignore that click.
  consumeClick(): boolean
}

// Tracks one pointer from down to up on window, so a drag keeps working
// when the pointer leaves the element (or the element moves under it).
export function usePointerDrag<P>({
  threshold = 4,
  onMove,
  onEnd,
  onCancel,
}: PointerDragOptions<P>): PointerDrag<P> {
  const handlers = useLatest({ onMove, onEnd, onCancel })
  const cleanup = useRef<(() => void) | null>(null)
  const justDragged = useRef(false)

  useEffect(() => () => cleanup.current?.(), [])

  const start = useCallback(
    (down: ReactPointerEvent, payload: P) => {
      if (down.button !== 0) return
      down.preventDefault()
      cleanup.current?.()
      const { pointerId, clientX, clientY } = down
      let moved = false

      const move = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return
        if (!moved && Math.hypot(event.clientX - clientX, event.clientY - clientY) < threshold) {
          return
        }
        moved = true
        handlers.current.onMove?.(payload, event)
      }
      const up = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return
        cleanup.current?.()
        if (moved) {
          justDragged.current = true
          setTimeout(() => (justDragged.current = false))
        }
        handlers.current.onEnd?.(payload, event, moved)
      }
      const cancel = (event: PointerEvent) => {
        const { onCancel: cancelled } = handlers.current
        if (!cancelled) return up(event)
        if (event.pointerId !== pointerId) return
        cleanup.current?.()
        cancelled(payload, event)
      }

      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', cancel)
      cleanup.current = () => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
        window.removeEventListener('pointercancel', cancel)
        cleanup.current = null
      }
    },
    [threshold, handlers],
  )

  const consumeClick = useCallback(() => {
    if (!justDragged.current) return false
    justDragged.current = false
    return true
  }, [])

  return useMemo(() => ({ start, consumeClick }), [start, consumeClick])
}
