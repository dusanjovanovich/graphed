import { describe, expect, it } from 'vitest'

import { isEdgeElement } from './adapters'

describe('isEdgeElement', () => {
  it("tells every structure's lines from its nodes", () => {
    for (const line of ['e1', 'b2', 'l3', 'bl4', 'l:ca', 'hl:a', 'hlm2', 'up3', 'sl4'])
      expect(isEdgeElement(line)).toBe(true)
    for (const node of ['n1', 't2', 'h3', 'bn4', 'p:ca', 'p:', 'h:a', 'hm2', 'u3', 's4', 'v0'])
      expect(isEdgeElement(node)).toBe(false)
  })
})
