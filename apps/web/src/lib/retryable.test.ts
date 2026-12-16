import { describe, expect, it, vi } from 'vitest'

import { retryable } from './retryable'

describe('retryable', () => {
  it('loads once per key and shares the result', async () => {
    const load = vi.fn((key: string) => Promise.resolve(key.toUpperCase()))
    const get = retryable(load)
    expect(await get('a')).toBe('A')
    expect(await get('a')).toBe('A')
    expect(await get('b')).toBe('B')
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('forgets a failure, so the next call tries again', async () => {
    const load = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue('ok')
    const get = retryable(load)
    await expect(get()).rejects.toThrow('offline')
    expect(await get()).toBe('ok')
    expect(load).toHaveBeenCalledTimes(2)
  })
})
