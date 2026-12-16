import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useSubscription } from './use-subscription'

function createStore() {
  let value = 0
  const listeners = new Set<() => void>()
  return {
    get: () => value,
    set(next: number) {
      value = next
      for (const listener of listeners) listener()
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    size: () => listeners.size,
  }
}

describe('useSubscription', () => {
  it('re-renders with the latest snapshot and unsubscribes', () => {
    const store = createStore()
    const { result, unmount } = renderHook(() => useSubscription(store.subscribe, store.get))
    expect(result.current).toBe(0)
    act(() => store.set(3))
    expect(result.current).toBe(3)
    unmount()
    expect(store.size()).toBe(0)
  })
})
