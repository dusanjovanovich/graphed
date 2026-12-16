import { afterEach, describe, expect, it } from 'vitest'

import { createSafeStorage } from '@graphed/hooks'
import { makeStore } from '@/store'

import { sessionOf } from './session'
import { forgetSessionRead, keepSession, readSession, takeSession } from './session-start'

// a tab's storage with one saved session: the starter graph
function saved() {
  const storage = createSafeStorage(() => undefined)
  const state = makeStore({ storage: createSafeStorage(() => undefined) }).getState()
  const text = sessionOf(state, {
    structure: 'graph',
    algorithm: undefined,
    positionsOf: () => new Map(),
  })
  keepSession(text ?? '', storage)
  return storage
}

afterEach(() => {
  forgetSessionRead()
  history.replaceState(null, '', '/')
})

describe('reading the session at the start', () => {
  it('hands over what was saved, once', async () => {
    const storage = saved()
    await readSession(storage)
    expect(takeSession().map((restored) => restored.structure)).toContain('graph')
    expect(takeSession()).toEqual([])
    // a later visit to the shell doesn't read it again over newer work
    await readSession(storage)
    expect(takeSession()).toEqual([])
  })

  it('leaves the session alone when the address carries a share link', async () => {
    history.replaceState(null, '', '/graph/build#v2.abc')
    await readSession(saved())
    expect(takeSession()).toEqual([])
  })

  it('finds nothing in a tab that saved nothing', async () => {
    await readSession(createSafeStorage(() => undefined))
    expect(takeSession()).toEqual([])
  })
})
