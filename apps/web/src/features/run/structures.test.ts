import { describe, expect, it } from 'vitest'

import { registry } from '@graphed/engine'
import { structureKinds } from '@/routing'

import { optionSpecs } from './algorithm-options'
import { loadRunParts, widgetsFor } from './structures'

describe('the option widgets', () => {
  it("have an entry for every option kind a structure's algorithms use", async () => {
    for (const kind of structureKinds) {
      await loadRunParts(kind)
      const kinds = registry
        .algorithmsFor(kind)
        .flatMap((algorithm) => optionSpecs(algorithm).map(([, spec]) => spec.kind))
      for (const option of new Set(kinds)) expect(Object.keys(widgetsFor(kind))).toContain(option)
    }
  })
})
