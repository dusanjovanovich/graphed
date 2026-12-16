import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { useLocalStorage } from './use-storage'

afterEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

describe('useLocalStorage', () => {
  it('returns the initial value until something is stored', () => {
    const { result } = renderHook(() => useLocalStorage('k', 'dark'))
    expect(result.current[0]).toBe('dark')
  })

  it('stores JSON and reads it back', () => {
    const { result } = renderHook(() => useLocalStorage('k', { n: 1 }))
    act(() => result.current[1]({ n: 2 }))
    expect(result.current[0]).toEqual({ n: 2 })
    expect(localStorage.getItem('k')).toBe('{"n":2}')
  })

  it('supports functional updates', () => {
    const { result } = renderHook(() => useLocalStorage('count', 0))
    act(() => result.current[1]((n) => n + 1))
    act(() => result.current[1]((n) => n + 1))
    expect(result.current[0]).toBe(2)
  })

  it('applies two updates in one go, each to the one before', () => {
    const { result } = renderHook(() => useLocalStorage('count', 0))
    act(() => {
      result.current[1]((n) => n + 1)
      result.current[1]((n) => n + 1)
    })
    expect(result.current[0]).toBe(2)
  })

  it('keeps every hook on the same key in sync', () => {
    const a = renderHook(() => useLocalStorage('shared', 'x'))
    const b = renderHook(() => useLocalStorage('shared', 'x'))
    act(() => a.result.current[1]('y'))
    expect(b.result.current[0]).toBe('y')
  })

  it('picks up changes made in another tab, until unmounted', () => {
    const { result, unmount } = renderHook(() => useLocalStorage('k', 'a'))
    act(() => {
      localStorage.setItem('k', '"b"')
      window.dispatchEvent(new StorageEvent('storage', { key: 'k' }))
    })
    expect(result.current[0]).toBe('b')
    act(() => {
      localStorage.setItem('k', '"c"')
      window.dispatchEvent(new StorageEvent('storage', { key: 'other' }))
    })
    expect(result.current[0]).toBe('b')
    unmount()
  })

  it('falls back to the initial value for corrupt or rejected data', () => {
    localStorage.setItem('k', '{not json')
    expect(renderHook(() => useLocalStorage('k', 'safe')).result.current[0]).toBe('safe')

    localStorage.setItem('k', '"purple"')
    const parse = (v: unknown) => (v === 'light' || v === 'dark' ? v : undefined)
    expect(renderHook(() => useLocalStorage('k', 'dark', { parse })).result.current[0]).toBe('dark')
  })

  it('accepts values that pass the parser', () => {
    localStorage.setItem('k', '"light"')
    const parse = (v: unknown) => (v === 'light' || v === 'dark' ? v : undefined)
    expect(renderHook(() => useLocalStorage('k', 'dark', { parse })).result.current[0]).toBe(
      'light',
    )
  })
})
