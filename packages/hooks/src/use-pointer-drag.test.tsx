import { act, renderHook } from '@testing-library/react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { usePointerDrag } from './use-pointer-drag'

const down = (init: Partial<ReactPointerEvent> = {}) =>
  ({
    button: 0,
    pointerId: 1,
    clientX: 0,
    clientY: 0,
    preventDefault: vi.fn(),
    ...init,
  }) as unknown as ReactPointerEvent

function pointer(type: string, init: { x?: number; y?: number; id?: number } = {}) {
  const event = new MouseEvent(type, { clientX: init.x ?? 0, clientY: init.y ?? 0 })
  Object.defineProperty(event, 'pointerId', { value: init.id ?? 1 })
  window.dispatchEvent(event)
}

describe('usePointerDrag', () => {
  it('treats small movement as a click', () => {
    const onMove = vi.fn()
    const onEnd = vi.fn()
    const { result } = renderHook(() => usePointerDrag({ onMove, onEnd }))
    act(() => result.current.start(down(), 'node'))
    pointer('pointermove', { x: 2, y: 1 })
    pointer('pointerup', { x: 2, y: 1 })
    expect(onMove).not.toHaveBeenCalled()
    expect(onEnd).toHaveBeenCalledWith('node', expect.anything(), false)
    expect(result.current.consumeClick()).toBe(false)
  })

  it('reports moves past the threshold and swallows the trailing click once', () => {
    vi.useFakeTimers()
    const onMove = vi.fn()
    const onEnd = vi.fn()
    const { result } = renderHook(() => usePointerDrag({ threshold: 4, onMove, onEnd }))
    act(() => result.current.start(down(), 'node'))
    pointer('pointermove', { x: 10, y: 0 })
    pointer('pointermove', { x: 20, y: 0 })
    pointer('pointerup', { x: 20, y: 0 })
    expect(onMove).toHaveBeenCalledTimes(2)
    expect(onEnd).toHaveBeenCalledWith('node', expect.anything(), true)
    expect(result.current.consumeClick()).toBe(true)
    expect(result.current.consumeClick()).toBe(false)

    // an unconsumed flag expires on the next tick
    act(() => result.current.start(down(), 'node'))
    pointer('pointermove', { x: 30, y: 0 })
    pointer('pointerup', { x: 30, y: 0 })
    vi.runAllTimers()
    expect(result.current.consumeClick()).toBe(false)
    vi.useRealTimers()
  })

  it('ignores other pointers, non-primary buttons, and stops after release', () => {
    const onMove = vi.fn()
    const onEnd = vi.fn()
    const { result } = renderHook(() => usePointerDrag({ onMove, onEnd }))
    act(() => result.current.start(down({ button: 2 }), 'x'))
    pointer('pointerup')
    expect(onEnd).not.toHaveBeenCalled()

    act(() => result.current.start(down(), 'x'))
    pointer('pointermove', { x: 50, id: 2 })
    pointer('pointerup', { id: 2 })
    expect(onMove).not.toHaveBeenCalled()
    expect(onEnd).not.toHaveBeenCalled()
    pointer('pointerup')
    pointer('pointermove', { x: 50 })
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(onMove).not.toHaveBeenCalled()
  })

  it('tells a drag the browser took away from a release', () => {
    const onEnd = vi.fn()
    const onCancel = vi.fn()
    const { result } = renderHook(() => usePointerDrag({ onEnd, onCancel }))
    act(() => result.current.start(down(), 'node'))
    pointer('pointermove', { x: 20 })
    pointer('pointercancel', { x: 20 })
    expect(onCancel).toHaveBeenCalledWith('node', expect.anything())
    expect(onEnd).not.toHaveBeenCalled()
  })

  it('ends a cancelled drag like a release when nothing handles the cancel', () => {
    const onEnd = vi.fn()
    const { result } = renderHook(() => usePointerDrag({ onEnd }))
    act(() => result.current.start(down(), 'node'))
    pointer('pointermove', { x: 20 })
    pointer('pointercancel', { x: 20 })
    expect(onEnd).toHaveBeenCalledWith('node', expect.anything(), true)
  })

  it('removes listeners on unmount', () => {
    const onEnd = vi.fn()
    const { result, unmount } = renderHook(() => usePointerDrag({ onEnd }))
    act(() => result.current.start(down(), 'x'))
    unmount()
    pointer('pointerup')
    expect(onEnd).not.toHaveBeenCalled()
  })
})
