import { describe, expect, it } from 'vitest'

import { graphOf } from '@graphed/engine'
import { createSafeStorage } from '@graphed/hooks'
import { makeStore } from '@/store'
import { documentLoaded, selectGraph } from '@/store/document'
import { selectSharedRun, sharedRunOpened } from '@/store/player'

import { openSession, sessionOf, type SessionContext } from './session'

const store = () => makeStore({ storage: createSafeStorage(() => undefined) })

const context = (more: Partial<SessionContext> = {}): SessionContext => ({
  structure: 'graph',
  algorithm: undefined,
  positionsOf: () => new Map(),
  ...more,
})

describe("a tab's session", () => {
  it('brings back the structure, where its nodes were and the step of the run', async () => {
    const before = store()
    const graph = graphOf('A-B B-C C-D')
    before.dispatch(documentLoaded({ kind: 'graph', structure: graph }))
    before.dispatch(
      sharedRunOpened({ algorithm: 'bfs', structure: 'graph', options: {}, index: 4 }),
    )
    const positions = new Map(graph.nodes.map((n, i) => [n.id, { x: i * 40, y: i * 10 }]))
    const saved = sessionOf(
      before.getState(),
      context({ algorithm: 'bfs', positionsOf: () => positions }),
    )

    const after = store()
    const [restored] = await openSession(saved ?? '')
    expect(restored?.structure).toBe('graph')
    expect(restored?.positions.get(graph.nodes[1]!.id)).toEqual({ x: 40, y: 10 })
    for (const action of restored?.actions ?? []) after.dispatch(action)
    expect(selectGraph(after.getState()).nodes.map((n) => n.label)).toEqual(['A', 'B', 'C', 'D'])
    expect(selectSharedRun(after.getState(), 'bfs').step).toBe(4)
  })

  it('saves no run outside Run, and only the structures that were opened', () => {
    const saved = JSON.parse(sessionOf(store().getState(), context()) ?? '{}') as object
    expect(Object.keys(saved)).toEqual(['graph'])
    expect(saved).not.toHaveProperty('graph.r')
  })

  it('ignores what it cannot read: other text, another shape, a structure that breaks its rules', async () => {
    expect(await openSession('not json')).toEqual([])
    expect(await openSession('[1,2]')).toEqual([])
    expect(await openSession('{"graph":{"k":"graph","d":"nonsense"},"spoon":{}}')).toEqual([])
  })
})
