import { describe, expect, it } from 'vitest'

import { registry, structures } from '@graphed/engine'

import {
  algorithmKinds,
  algorithmsFor,
  findAlgorithm,
  loadAlgorithms,
  loadAllAlgorithms,
} from './algorithms'

describe('algorithms by structure', () => {
  it('has a source for every structure the engine has', () => {
    const sorted = (kinds: readonly string[]) => kinds.toSorted((a, b) => a.localeCompare(b))
    expect(sorted(algorithmKinds)).toEqual(sorted(structures.all.map((s) => s.kind)))
  })

  it("loads one structure's algorithms, in the registry's order, then finds them by id", async () => {
    await loadAlgorithms('tree')
    expect(algorithmsFor('tree')).toEqual(registry.algorithmsFor('tree'))
    expect(findAlgorithm('bst-insert')).toBe(registry.get('bst-insert'))
    expect(await loadAlgorithms('nope')).toEqual([])
    await loadAllAlgorithms()
    expect(algorithmKinds.flatMap(algorithmsFor)).toHaveLength(registry.all.length)
  })
})
