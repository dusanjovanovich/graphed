import { act, renderHook } from '@testing-library/react'
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { useResizable, type ResizableOptions } from './use-resizable'

const options = (overrides: Partial<ResizableOptions> = {}): ResizableOptions => ({
  size: 320,
  onSize: vi.fn(),
  min: 280,
  max: 520,
  initial: 320,
  ...overrides,
})

const key = (name: string) => ({ key: name, preventDefault: vi.fn() }) as unknown as KeyboardEvent

function pointer(type: string, x: number) {
  const event = new MouseEvent(type, { clientX: x })
  Object.defineProperty(event, 'pointerId', { value: 1 })
  window.dispatchEvent(event)
}

describe('useResizable', () => {
  it('is a focusable vertical separator with its value and limits', () => {
    const { result } = renderHook(() => useResizable(options()))
    expect(result.current).toMatchObject({
      role: 'separator',
      tabIndex: 0,
      'aria-orientation': 'vertical',
      'aria-valuenow': 320,
      'aria-valuemin': 280,
      'aria-valuemax': 520,
    })
  })

  it('grows a right-hand pane when its start edge is dragged left, within the limits', () => {
    const onSize = vi.fn()
    const { result } = renderHook(() => useResizable(options({ onSize })))
    const down = { button: 0, pointerId: 1, clientX: 500, preventDefault: vi.fn() }
    act(() => result.current.onPointerDown(down as unknown as ReactPointerEvent))
    pointer('pointermove', 450)
    expect(onSize).toHaveBeenLastCalledWith(370)
    pointer('pointermove', 100)
    expect(onSize).toHaveBeenLastCalledWith(520)
    pointer('pointerup', 100)
  })

  it('goes back to where it started when the browser takes the drag away', () => {
    const onSize = vi.fn()
    const { result } = renderHook(() => useResizable(options({ onSize })))
    const down = { button: 0, pointerId: 1, clientX: 500, preventDefault: vi.fn() }
    act(() => result.current.onPointerDown(down as unknown as ReactPointerEvent))
    pointer('pointermove', 450)
    pointer('pointercancel', 450)
    expect(onSize).toHaveBeenLastCalledWith(320)
  })

  it('steps with the arrow keys, jumps with Home and End, resets on double-click', () => {
    const onSize = vi.fn()
    const { result } = renderHook(() => useResizable(options({ onSize, size: 400 })))
    result.current.onKeyDown(key('ArrowLeft'))
    expect(onSize).toHaveBeenLastCalledWith(416)
    result.current.onKeyDown(key('ArrowRight'))
    expect(onSize).toHaveBeenLastCalledWith(384)
    result.current.onKeyDown(key('Home'))
    expect(onSize).toHaveBeenLastCalledWith(280)
    result.current.onKeyDown(key('End'))
    expect(onSize).toHaveBeenLastCalledWith(520)
    result.current.onDoubleClick()
    expect(onSize).toHaveBeenLastCalledWith(320)
    onSize.mockClear()
    result.current.onKeyDown(key('a'))
    expect(onSize).not.toHaveBeenCalled()
  })

  it('reverses direction for a handle on the end edge', () => {
    const onSize = vi.fn()
    const { result } = renderHook(() => useResizable(options({ onSize, edge: 'end' })))
    result.current.onKeyDown(key('ArrowRight'))
    expect(onSize).toHaveBeenLastCalledWith(336)
  })
})
