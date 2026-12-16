import { useCallback, useSyncExternalStore } from 'react'

export type Subscribe = (onChange: () => void) => () => unknown

// Reads a value from an external store (layout, viewport, …) and re-renders
// only when the snapshot changes. Pass a stable `subscribe` (module-level
// or memoized); snapshots must be primitives or stable references.
export function useSubscription<T>(subscribe: Subscribe, getSnapshot: () => T): T {
  const wrapped = useCallback(
    (onChange: () => void) => {
      const unsubscribe = subscribe(onChange)
      return () => void unsubscribe()
    },
    [subscribe],
  )
  return useSyncExternalStore(wrapped, getSnapshot, getSnapshot)
}
