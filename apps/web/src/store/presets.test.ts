import { describe, expect, it, vi } from 'vitest'

import { createSafeStorage } from '@graphed/hooks'

import { makeStore } from './index'
import { loadPreset } from './presets'

describe('loading a preset', () => {
  it('puts it in the store and resolves true', async () => {
    const store = makeStore({ storage: createSafeStorage(() => undefined) })
    await expect(store.dispatch(loadPreset('graph', 'tree'))).resolves.toBe(true)
  })

  it("resolves false, without an unhandled rejection, when the structure's code can't load", async () => {
    vi.doMock('./tree', () => ({
      treePresetLoaded: () => {
        throw new Error('offline')
      },
    }))
    vi.resetModules()
    const { makeStore: make } = await import('./index')
    const { loadPreset: load } = await import('./presets')
    const store = make({ storage: createSafeStorage(() => undefined) })
    await expect(store.dispatch(load('tree', 'any'))).resolves.toBe(false)
    vi.doUnmock('./tree')
  })
})
