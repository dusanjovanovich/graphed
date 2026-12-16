import { describe, expect, it } from 'vitest'

import { placeNewNode } from './placement'

describe('placeNewNode', () => {
  it('goes beside the anchor', () => {
    expect(placeNewNode({ x: 10, y: 10 }, { x: 0, y: 0 }, 3)).toEqual({ x: 90, y: 30 })
  })

  it('staggers around the centre without an anchor, repeating every five', () => {
    expect(placeNewNode(undefined, { x: 100, y: 100 }, 0)).toEqual({ x: 100, y: 100 })
    expect(placeNewNode(undefined, { x: 100, y: 100 }, 2)).toEqual({ x: 124, y: 124 })
    expect(placeNewNode(undefined, { x: 100, y: 100 }, 5)).toEqual({ x: 100, y: 100 })
  })
})
