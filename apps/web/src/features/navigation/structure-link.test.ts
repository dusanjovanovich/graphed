import { describe, expect, it } from 'vitest'

import { structureLink } from './structure-link'

describe('structureLink', () => {
  it('keeps Run on the structure, with the last algorithm when there is one', () => {
    expect(structureLink('tree', 'run')).toBe('/tree/run')
    expect(structureLink('tree', 'run', 'inorder')).toBe('/tree/run/inorder')
  })

  it('keeps Learn the same way', () => {
    expect(structureLink('heap', 'learn')).toBe('/heap/learn')
    expect(structureLink('heap', 'learn', 'heap-sort')).toBe('/heap/learn/heap-sort')
  })

  it('keeps the C++ page on the other structure’s', () => {
    expect(structureLink('trie', 'learn', 'trie-insert', true)).toBe('/trie/learn/cpp')
  })

  it('goes to Build from Build and from anywhere else', () => {
    expect(structureLink('graph', 'build', 'dfs')).toBe('/graph/build')
    expect(structureLink('graph', null, 'dfs')).toBe('/graph/build')
  })
})
