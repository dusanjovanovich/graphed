import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useControllableState } from './use-controllable-state'

describe('useControllableState', () => {
  it('manages its own value when uncontrolled', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useControllableState({ defaultValue: 'a', onChange }))
    act(() => result.current[1]('b'))
    expect(result.current[0]).toBe('b')
    expect(onChange).toHaveBeenCalledWith('b')
  })

  it('follows the value prop when controlled', () => {
    const onChange = vi.fn()
    const { result, rerender } = renderHook(
      ({ value }) => useControllableState({ value, defaultValue: 'a', onChange }),
      { initialProps: { value: 'x' } },
    )
    act(() => result.current[1]('y'))
    expect(result.current[0]).toBe('x')
    expect(onChange).toHaveBeenCalledWith('y')
    rerender({ value: 'y' })
    expect(result.current[0]).toBe('y')
  })

  it('skips onChange when the value does not change', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useControllableState({ defaultValue: 1, onChange }))
    act(() => result.current[1](1))
    expect(onChange).not.toHaveBeenCalled()
  })
})
