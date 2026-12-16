import { useEffect, useEffectEvent, type RefObject } from 'react'

// Calls back whenever the element's size changes. No-op where
// ResizeObserver is missing.
export function useResizeObserver(
  ref: RefObject<Element | null>,
  callback: (entry: ResizeObserverEntry) => void,
): void {
  const onResize = useEffectEvent(callback)
  useEffect(() => {
    const element = ref.current
    if (!element || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) onResize(entry)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
}
