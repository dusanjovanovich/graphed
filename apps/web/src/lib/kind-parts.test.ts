import { describe, expect, it, vi } from 'vitest'

import { kindParts } from './kind-parts'

describe('kindParts', () => {
  it('gives parts that come with the view at once', () => {
    const parts = kindParts({ a: 'A', b: () => Promise.resolve('B') }, 'parts')
    expect(parts.get('a')).toBe('A')
  })

  it('reads loaded parts only after their load, and says which are missing', async () => {
    const parts = kindParts({ a: 'A', b: () => Promise.resolve('B') }, 'Run parts')
    expect(() => parts.get('b')).toThrow("The b Run parts haven't loaded")
    await parts.load('b')
    expect(parts.get('b')).toBe('B')
  })

  it('loads once, and again after a failure', async () => {
    const source = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue('B')
    const parts = kindParts({ b: source }, 'parts')
    await expect(parts.load('b')).rejects.toThrow('offline')
    await parts.load('b')
    await parts.load('b')
    expect(source).toHaveBeenCalledTimes(2)
    expect(parts.get('b')).toBe('B')
  })
})
