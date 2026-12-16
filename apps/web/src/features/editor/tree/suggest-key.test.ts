import { describe, expect, it } from 'vitest'

import { bstOf, createTreeView } from '@graphed/engine'

import { suggestKey } from './suggest-key'

describe('suggestKey', () => {
  const view = createTreeView(bstOf('8 4 12 2'))
  const id = (key: number) => view.nodes().find((n) => view.key(n) === key)!

  it('fits a child between its parent and the next key in order', () => {
    expect(suggestKey(view, id(4), 'right')).toBe(6)
    expect(suggestKey(view, id(12), 'left')).toBe(10)
  })

  it('steps past the ends of the order', () => {
    expect(suggestKey(view, id(12), 'right')).toBe(22)
    expect(suggestKey(view, id(2), 'left')).toBe(-8)
  })

  it('goes one past the parent when there is no room', () => {
    const tight = createTreeView(bstOf('8 7'))
    expect(suggestKey(tight, tight.nodes()[0]!, 'left')).toBe(7)
  })
})
