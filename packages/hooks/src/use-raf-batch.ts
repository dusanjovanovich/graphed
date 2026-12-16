import { useCallback, useEffect, useRef } from 'react'

import { useLatest } from './use-latest'

// Returns a schedule() function: however often it's called, `callback`
// runs at most once per animation frame. Pending frames are cancelled on
// unmount.
export function useRafBatch(callback: () => void): () => void {
  const latest = useLatest(callback)
  const frame = useRef(0)

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
    },
    [],
  )

  return useCallback(() => {
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      latest.current()
    })
  }, [latest])
}
