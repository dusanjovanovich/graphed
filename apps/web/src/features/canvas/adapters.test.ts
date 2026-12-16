import { describe, expect, it } from 'vitest'

import { baseRoles, registry } from '@graphed/engine'
import { vizRoles } from '@graphed/viz'

import { toVizRole, toVizRoles } from './adapters'

// viz can't import the engine, so the two role lists are kept equal here
describe('roles between the engine and the canvas', () => {
  it('gives every engine role a look on the canvas', () => {
    expect([...vizRoles].toSorted()).toEqual([...baseRoles].toSorted())
    for (const algorithm of registry.all)
      for (const role of algorithm.structure.roles) expect(toVizRole(role)).toBe(role)
  })

  it('drops a role the canvas has no look for', () => {
    expect(toVizRoles({ n1: 'visited', n2: 'glowing' })).toEqual({ n1: 'visited' })
    expect(toVizRole(undefined)).toBeUndefined()
  })
})
