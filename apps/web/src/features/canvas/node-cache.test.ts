import { describe, expect, it } from 'vitest'
import { nodeCache } from './node-cache'

const make = (id: string) => () => ({ id, label: '' })

describe('nodeCache', () => {
  it('returns the same object for the same key', () => {
    const cache = nodeCache()
    expect(cache('a', make('a'))).toBe(cache('a', make('a')))
  })

  it('returns a new object for a different key', () => {
    const cache = nodeCache()
    expect(cache('a', make('a'))).not.toBe(cache('b', make('a')))
  })

  it('evicts the oldest key past the limit', () => {
    const cache = nodeCache(2)
    const a = cache('a', make('a'))
    const b = cache('b', make('b'))
    cache('c', make('c'))
    expect(cache('b', make('b'))).toBe(b)
    expect(cache('a', make('a'))).not.toBe(a)
  })

  it('refreshes a key on a hit', () => {
    const cache = nodeCache(2)
    const a = cache('a', make('a'))
    cache('b', make('b'))
    cache('a', make('a'))
    cache('c', make('c'))
    expect(cache('a', make('a'))).toBe(a)
  })
})
