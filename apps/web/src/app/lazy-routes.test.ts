import { afterEach, describe, expect, it, vi } from 'vitest'

import { whenIdle } from './lazy-routes'

describe('whenIdle', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('falls back to a timer where the browser has no idle callback (Safari)', () => {
    vi.useFakeTimers()
    vi.stubGlobal('requestIdleCallback', undefined)
    const work = vi.fn()
    whenIdle(work, 100)
    vi.advanceTimersByTime(99)
    expect(work).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(work).toHaveBeenCalledOnce()
  })

  it('uses the idle callback where there is one, and can be cancelled', () => {
    const cancel = vi.fn()
    vi.stubGlobal('requestIdleCallback', (work: () => void) => (work(), 7))
    vi.stubGlobal('cancelIdleCallback', cancel)
    const work = vi.fn()
    whenIdle(work)()
    expect(work).toHaveBeenCalledOnce()
    expect(cancel).toHaveBeenCalledWith(7)
  })
})
