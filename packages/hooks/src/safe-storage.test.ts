import { describe, expect, it } from 'vitest'

import { createSafeStorage } from './safe-storage'

function fakeStorage(overrides: Partial<Storage> = {}): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    ...overrides,
  }
}

describe('createSafeStorage', () => {
  it('reads and writes through to a working storage', () => {
    const backing = fakeStorage()
    const storage = createSafeStorage(() => backing)
    expect(storage.set('a', '1')).toBe(true)
    expect(backing.getItem('a')).toBe('1')
    expect(storage.get('a')).toBe('1')
    storage.remove('a')
    expect(storage.get('a')).toBeNull()
    expect(storage.persistent).toBe(true)
  })

  it('falls back to memory when the storage cannot even be reached', () => {
    const storage = createSafeStorage(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    expect(storage.set('a', '1')).toBe(false)
    expect(storage.get('a')).toBe('1')
    expect(storage.persistent).toBe(false)
    storage.remove('a')
    expect(storage.get('a')).toBeNull()
  })

  it('keeps a value in memory when a write fails (quota)', () => {
    const backing = fakeStorage({
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError')
      },
    })
    const storage = createSafeStorage(() => backing)
    expect(storage.set('a', '1')).toBe(false)
    expect(storage.get('a')).toBe('1')
  })

  it('treats a failing read or remove as empty', () => {
    const backing = fakeStorage({
      getItem: () => {
        throw new Error('boom')
      },
      removeItem: () => {
        throw new Error('boom')
      },
    })
    const storage = createSafeStorage(() => backing)
    expect(storage.get('a')).toBeNull()
    expect(() => storage.remove('a')).not.toThrow()
  })

  it('works without any storage (undefined)', () => {
    const storage = createSafeStorage(() => undefined)
    expect(storage.set('a', '1')).toBe(false)
    expect(storage.get('a')).toBe('1')
  })
})
