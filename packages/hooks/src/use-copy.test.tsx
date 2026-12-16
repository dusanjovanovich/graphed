import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useCopy } from './use-copy'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const clipboard = (writeText: (text: string) => Promise<void>) =>
  vi.stubGlobal('navigator', { clipboard: { writeText } })

describe('useCopy', () => {
  it('copies, reports it, and clears the status after a while', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn(() => Promise.resolve())
    clipboard(writeText)
    const { result } = renderHook(() => useCopy(1000))
    await act(async () => expect(await result.current.copy('hello')).toBe(true))
    expect(writeText).toHaveBeenCalledWith('hello')
    expect(result.current.status).toBe('copied')
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(result.current.status).toBeNull()
  })

  it('reports a refused or missing clipboard without throwing', async () => {
    clipboard(() => Promise.reject(new Error('denied')))
    const { result } = renderHook(() => useCopy())
    await act(async () => expect(await result.current.copy('x')).toBe(false))
    expect(result.current.status).toBe('failed')
    vi.stubGlobal('navigator', {})
    await act(async () => expect(await result.current.copy('x')).toBe(false))
    act(() => result.current.reset())
    expect(result.current.status).toBeNull()
  })

  it('writes a text given as it is within the call, and a promised one when it arrives', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    clipboard(writeText)
    const { result } = renderHook(() => useCopy())
    let copied: Promise<boolean> | undefined
    act(() => {
      copied = result.current.copy('now')
    })
    // no await before the write: still inside the click
    expect(writeText).toHaveBeenCalledWith('now')
    await act(async () => expect(await copied).toBe(true))
    await act(async () => expect(await result.current.copy(Promise.resolve('later'))).toBe(true))
    expect(writeText).toHaveBeenLastCalledWith('later')
  })

  it('reports a text that failed to arrive', async () => {
    clipboard(vi.fn(() => Promise.resolve()))
    const { result } = renderHook(() => useCopy())
    await act(async () =>
      expect(await result.current.copy(Promise.reject(new Error('offline')))).toBe(false),
    )
    expect(result.current.status).toBe('failed')
  })
})
