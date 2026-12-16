import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useLastDefined } from './use-last-defined'

describe('useLastDefined', () => {
  it('keeps the last value while the input is undefined, and follows new ones', () => {
    const { result, rerender } = renderHook(({ value }) => useLastDefined(value), {
      initialProps: { value: undefined as string | undefined },
    })
    expect(result.current).toBeUndefined()
    rerender({ value: 'bfs' })
    expect(result.current).toBe('bfs')
    rerender({ value: undefined })
    expect(result.current).toBe('bfs')
    rerender({ value: 'dfs' })
    expect(result.current).toBe('dfs')
  })
})
