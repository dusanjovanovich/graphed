import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { bstOf, graphOf } from '@graphed/engine'
import { createSafeStorage } from '@graphed/hooks'

import { elementsRemoved, graphLoaded, nodeAdded } from './document'
import { childAdded, rootPlanted, treeLoaded } from './tree'
import { makeStore } from './index'
import {
  optionChanged,
  playbackListening,
  playbackPaused,
  playbackToggled,
  playerOpened,
  selectCurrentStep,
  selectEffectiveOptions,
  selectIsPlaying,
  selectPosition,
  selectRun,
  selectStepDiff,
  selectTrace,
  selectVisibleSteps,
  sharedRunOpened,
  speedStepped,
  stepChosen,
  stepMoved,
  stepScrubbed,
  stepToEnd,
  stepToStart,
} from './player'
import { detailedStepsToggled, playbackSpeedChanged, selectPlaybackSpeed } from './preferences'
import { loadAllAlgorithms } from '@/lib/algorithms'

// the player reads algorithms the route would have loaded
await loadAllAlgorithms()

const storeWith = (edges: string) => {
  const store = makeStore({ storage: createSafeStorage(() => undefined) })
  store.dispatch(playbackListening)
  store.dispatch(graphLoaded(graphOf(edges)))
  return store
}

describe('the trace', () => {
  it('is recorded from the graph and the stored options, once', () => {
    const store = storeWith('A-B B-C')
    const state = store.getState()
    expect(selectRun(state, 'bfs')).toBe(selectRun(store.getState(), 'bfs'))
    expect(selectTrace(state, 'bfs')?.result).toMatchObject({ order: ['n1', 'n2', 'n3'] })
    expect(selectRun(state, 'nope')).toBeNull()
    expect(selectTrace(state, 'nope')).toBeNull()
  })

  it('reports why an algorithm cannot run', () => {
    const store = storeWith('A')
    store.dispatch(elementsRemoved(['n1']))
    expect(selectRun(store.getState(), 'bfs')).toMatchObject({ ok: false, code: 'requirements' })
    expect(selectPosition(store.getState(), 'bfs')).toEqual({ index: 0, total: 0, step: 0 })
    expect(selectCurrentStep(store.getState(), 'bfs')).toBeNull()
    expect(selectStepDiff(store.getState(), 'bfs')).toBeNull()
  })

  it('uses the start node, and falls back when it is deleted', () => {
    const store = storeWith('A-B B-C')
    store.dispatch(optionChanged({ algorithm: 'bfs', key: 'start', value: 'n3' }))
    expect(selectTrace(store.getState(), 'bfs')?.result).toMatchObject({
      order: ['n3', 'n2', 'n1'],
    })
    store.dispatch(elementsRemoved(['n3']))
    expect(selectTrace(store.getState(), 'bfs')?.result).toMatchObject({ order: ['n1', 'n2'] })
  })
})

describe('stepping', () => {
  it('moves over major steps only, unless detailed', () => {
    const store = storeWith('A-B')
    const trace = selectTrace(store.getState(), 'bfs')!
    const visible = selectVisibleSteps(store.getState(), 'bfs')
    expect(visible.length).toBeLessThan(trace.steps.length)
    expect(
      visible.every(
        (i, k) => trace.steps[i]!.level === 'major' || k === 0 || k === visible.length - 1,
      ),
    ).toBe(true)

    store.dispatch(stepMoved('bfs', 1))
    expect(selectPosition(store.getState(), 'bfs')).toMatchObject({ index: 1, step: visible[1] })
    store.dispatch(stepToEnd('bfs'))
    expect(selectPosition(store.getState(), 'bfs').index).toBe(visible.length - 1)
    store.dispatch(stepMoved('bfs', 5))
    expect(selectPosition(store.getState(), 'bfs').index).toBe(visible.length - 1)
    store.dispatch(stepToStart('bfs'))
    expect(selectPosition(store.getState(), 'bfs').index).toBe(0)

    store.dispatch(detailedStepsToggled())
    expect(selectPosition(store.getState(), 'bfs').total).toBe(trace.steps.length)
  })

  it('shows the visible step before a hidden one, without moving', () => {
    const store = storeWith('A-B')
    store.dispatch(detailedStepsToggled())
    const trace = selectTrace(store.getState(), 'bfs')!
    const minor = trace.steps.findIndex((step) => step.level === 'minor')
    store.dispatch(stepChosen({ algorithm: 'bfs', index: minor }))
    store.dispatch(detailedStepsToggled())
    const { step } = selectPosition(store.getState(), 'bfs')
    expect(step).toBeLessThan(minor)
    expect(trace.steps[step]!.level).toBe('major')
    expect(selectCurrentStep(store.getState(), 'bfs')).toBe(trace.steps[step])
  })

  it('diffs against the previous visible step', () => {
    const store = storeWith('A-B')
    expect(selectStepDiff(store.getState(), 'bfs')?.roles).toEqual([
      { id: 'n1', from: undefined, to: 'frontier' },
    ])
    store.dispatch(stepScrubbed('bfs', 1))
    expect(selectStepDiff(store.getState(), 'bfs')?.roles).toEqual([
      { id: 'n1', from: 'frontier', to: 'current' },
    ])
  })

  it('starts over for another algorithm, an option or another graph', () => {
    const store = storeWith('A-B B-C')
    store.dispatch(stepMoved('bfs', 2))
    expect(selectPosition(store.getState(), 'dfs').index).toBe(0)
    store.dispatch(stepMoved('dfs', 1))
    expect(selectPosition(store.getState(), 'bfs').index).toBe(0)
    expect(selectPosition(store.getState(), 'dfs').index).toBe(1)

    store.dispatch(optionChanged({ algorithm: 'dfs', key: 'start', value: 'n2' }))
    expect(selectPosition(store.getState(), 'dfs').index).toBe(0)

    store.dispatch(stepMoved('dfs', 1))
    store.dispatch(nodeAdded({}))
    expect(selectPosition(store.getState(), 'dfs').index).toBe(0)

    // coming back to Run keeps the step; another algorithm starts over
    store.dispatch(playerOpened({ algorithm: 'dfs', structure: 'graph' }))
    store.dispatch(stepMoved('dfs', 1))
    store.dispatch(playerOpened({ algorithm: 'dfs', structure: 'graph' }))
    expect(selectPosition(store.getState(), 'dfs').index).toBe(1)
    store.dispatch(playerOpened({ algorithm: 'bfs', structure: 'graph' }))
    expect(selectPosition(store.getState(), 'bfs').index).toBe(0)
  })

  it('opens a shared run at its step and options, once', () => {
    const store = storeWith('A-B B-C C-D')
    store.dispatch(
      sharedRunOpened({ algorithm: 'bfs', structure: 'graph', options: { start: 'n2' }, index: 3 }),
    )
    expect(selectPosition(store.getState(), 'bfs').step).toBe(3)
    expect(selectEffectiveOptions(store.getState(), 'bfs')).toEqual({ start: 'n2' })
    // Run mounting afterwards keeps the shared step, and so does coming back
    store.dispatch(playerOpened({ algorithm: 'bfs', structure: 'graph' }))
    expect(selectPosition(store.getState(), 'bfs').step).toBe(3)
    store.dispatch(playerOpened({ algorithm: 'bfs', structure: 'graph' }))
    expect(selectPosition(store.getState(), 'bfs').step).toBe(3)
  })

  it('forgets a shared step once the user moves on in a Run already open', () => {
    const store = storeWith('A-B B-C C-D')
    // Run shows bfs, so it won't mount again for the link
    store.dispatch(playerOpened({ algorithm: 'bfs', structure: 'graph' }))
    store.dispatch(sharedRunOpened({ algorithm: 'bfs', structure: 'graph', options: {}, index: 3 }))
    store.dispatch(stepChosen({ algorithm: 'bfs', index: 1 }))
    // coming back keeps the user's step, not the link's
    store.dispatch(playerOpened({ algorithm: 'bfs', structure: 'graph' }))
    expect(selectPosition(store.getState(), 'bfs').step).toBe(1)
  })
})

describe('a shared run of another structure', () => {
  it('drops its pending step when that structure is edited', () => {
    const store = makeStore({ storage: createSafeStorage(() => undefined) })
    store.dispatch(treeLoaded(bstOf('')))
    store.dispatch(rootPlanted({ key: 5 }))
    // the previous run was a graph's
    store.dispatch(playerOpened({ algorithm: 'bfs', structure: 'graph' }))
    store.dispatch(
      sharedRunOpened({ algorithm: 'bst-insert', structure: 'tree', options: {}, index: 2 }),
    )
    expect(store.getState().player.opening).not.toBeNull()
    store.dispatch(childAdded({ parent: 't1', side: 'left', key: 3 }))
    expect(store.getState().player).toMatchObject({ index: 0, opening: null })
  })
})

describe('playback', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('steps once per tick at the current speed and stops at the end', async () => {
    const store = storeWith('A-B')
    const { total } = selectPosition(store.getState(), 'bfs')
    store.dispatch(playbackToggled('bfs'))
    expect(selectIsPlaying(store.getState(), 'bfs')).toBe(true)
    await vi.advanceTimersByTimeAsync(1000)
    expect(selectPosition(store.getState(), 'bfs').index).toBe(1)

    store.dispatch(playbackSpeedChanged(4))
    await vi.advanceTimersByTimeAsync(1000 + 250 * total)
    expect(selectPosition(store.getState(), 'bfs').index).toBe(total - 1)
    expect(selectIsPlaying(store.getState(), 'bfs')).toBe(false)

    // playing again from the end rewinds
    store.dispatch(playbackToggled('bfs'))
    expect(selectPosition(store.getState(), 'bfs').index).toBe(0)
    store.dispatch(playbackToggled('bfs'))
    expect(selectIsPlaying(store.getState(), 'bfs')).toBe(false)
  })

  it('stops when paused or when the graph changes', async () => {
    const store = storeWith('A-B B-C')
    store.dispatch(playbackToggled('bfs'))
    store.dispatch(playbackPaused())
    await vi.advanceTimersByTimeAsync(3000)
    expect(selectPosition(store.getState(), 'bfs').index).toBe(0)

    store.dispatch(playbackToggled('bfs'))
    await vi.advanceTimersByTimeAsync(1000)
    store.dispatch(nodeAdded({}))
    expect(selectIsPlaying(store.getState(), 'bfs')).toBe(false)
    await vi.advanceTimersByTimeAsync(3000)
    expect(selectPosition(store.getState(), 'bfs').index).toBe(0)
  })

  it('does not play a single step', () => {
    const store = storeWith('A')
    store.dispatch(detailedStepsToggled())
    store.dispatch(elementsRemoved(['n1']))
    store.dispatch(playbackToggled('bfs'))
    expect(selectIsPlaying(store.getState(), 'bfs')).toBe(false)
  })
})

describe('speed', () => {
  it('steps through the preset speeds, within bounds', () => {
    const store = storeWith('A')
    store.dispatch(speedStepped(1))
    expect(selectPlaybackSpeed(store.getState())).toBe(2)
    store.dispatch(speedStepped(1))
    store.dispatch(speedStepped(1))
    expect(selectPlaybackSpeed(store.getState())).toBe(4)
    store.dispatch(playbackSpeedChanged(0.3))
    store.dispatch(speedStepped(-1))
    expect(selectPlaybackSpeed(store.getState())).toBe(0.25)
  })
})
