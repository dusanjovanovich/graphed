import { describe, expect, it } from 'vitest'

import { storageKey } from './storage-key'

describe('storageKey', () => {
  it('namespaces and versions a key', () => {
    expect(storageKey('theme')).toBe('graphed:theme:v1')
    expect(storageKey('prefs', 3)).toBe('graphed:prefs:v3')
  })
})
