import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useRafBatch } from './use-raf-batch'

afterEach(() => vi.unstubAllGlobals())

describe('useRafBatch', () => {
  it('runs the callback once per frame however often it is scheduled', () => {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const callback = vi.fn()
    const { result } = renderHook(() => useRafBatch(callback))
    result.current()
    result.current()
    result.current()
    expect(frames).toHaveLength(1)
    frames[0]!(0)
    expect(callback).toHaveBeenCalledTimes(1)
    result.current()
    expect(frames).toHaveLength(2)
  })

  it('cancels a pending frame on unmount', () => {
    vi.stubGlobal('requestAnimationFrame', () => 42)
    const cancel = vi.fn()
    vi.stubGlobal('cancelAnimationFrame', cancel)
    const { result, unmount } = renderHook(() => useRafBatch(() => {}))
    result.current()
    unmount()
    expect(cancel).toHaveBeenCalledWith(42)
  })
})

describe('useRafBatch with a changing callback', () => {
  it('runs the latest callback', () => {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const first = vi.fn()
    const second = vi.fn()
    const { result, rerender } = renderHook(({ cb }) => useRafBatch(cb), {
      initialProps: { cb: first },
    })
    result.current()
    rerender({ cb: second })
    frames[0]!(0)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })
})
