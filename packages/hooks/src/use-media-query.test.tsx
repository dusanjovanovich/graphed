import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useMediaQuery, usePrefersColorScheme, usePrefersReducedMotion } from './use-media-query'

function mockMatchMedia(initial: Record<string, boolean>) {
  const state = { ...initial }
  const listeners = new Map<string, Set<() => void>>()
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return state[query] ?? false
    },
    addEventListener: (_: string, cb: () => void) => {
      listeners.set(query, (listeners.get(query) ?? new Set()).add(cb))
    },
    removeEventListener: (_: string, cb: () => void) => listeners.get(query)?.delete(cb),
  }))
  return {
    set(query: string, matches: boolean) {
      state[query] = matches
      for (const cb of listeners.get(query) ?? []) cb()
    },
    listenerCount: (query: string) => listeners.get(query)?.size ?? 0,
  }
}

afterEach(() => vi.unstubAllGlobals())

describe('useMediaQuery', () => {
  it('follows the media query', () => {
    const media = mockMatchMedia({ '(min-width: 600px)': false })
    const { result, unmount } = renderHook(() => useMediaQuery('(min-width: 600px)'))
    expect(result.current).toBe(false)
    act(() => media.set('(min-width: 600px)', true))
    expect(result.current).toBe(true)
    unmount()
    expect(media.listenerCount('(min-width: 600px)')).toBe(0)
  })

  it('uses the fallback without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined)
    expect(renderHook(() => useMediaQuery('(x)', true)).result.current).toBe(true)
  })

  it('reports motion and color scheme preferences', () => {
    const media = mockMatchMedia({
      '(prefers-reduced-motion: reduce)': true,
      '(prefers-color-scheme: dark)': false,
    })
    expect(renderHook(() => usePrefersReducedMotion()).result.current).toBe(true)
    const scheme = renderHook(() => usePrefersColorScheme())
    expect(scheme.result.current).toBe('light')
    act(() => media.set('(prefers-color-scheme: dark)', true))
    expect(scheme.result.current).toBe('dark')
  })
})
