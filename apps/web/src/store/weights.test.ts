import { describe, expect, it } from 'vitest'

import { graphOf } from '@graphed/engine'
import { createSafeStorage } from '@graphed/hooks'

import {
  edgeAdded,
  edgeWeightSet,
  elementsRemoved,
  graphLoaded,
  selectGraph,
  selectIsWeighted,
  undo,
  weightedSet,
} from './document'
import { selectWeightEditing, weightEditEnded, weightEditStarted } from './editor'
import { makeStore } from './index'

const storeWith = (spec: string) => {
  const store = makeStore({ storage: createSafeStorage(() => undefined) })
  store.dispatch(graphLoaded(graphOf(spec)))
  return store
}
const weights = (store: ReturnType<typeof storeWith>) =>
  selectGraph(store.getState()).edges.map((e) => e.weight)

describe('weights', () => {
  it('turns weights on and off, undoably, keeping the values', () => {
    const store = storeWith('A-B B-C')
    store.dispatch(weightedSet(true))
    expect(selectIsWeighted(store.getState())).toBe(true)
    expect(weights(store)).toEqual([1, 1])

    store.dispatch(edgeWeightSet({ id: 'e1', weight: 7 }))
    store.dispatch(weightedSet(false))
    store.dispatch(weightedSet(true))
    expect(weights(store)).toEqual([7, 1])

    store.dispatch(undo('graph'))
    store.dispatch(undo('graph'))
    store.dispatch(undo('graph'))
    expect(weights(store)).toEqual([1, 1])
  })

  it('gives new edges the default weight only in a weighted graph', () => {
    const store = storeWith('A B')
    store.dispatch(edgeAdded({ source: 'n1', target: 'n2' }))
    expect(weights(store)).toEqual([undefined])
    store.dispatch(weightedSet(true))
    store.dispatch(edgeAdded({ source: 'n2', target: 'n1' }))
    expect(weights(store)).toEqual([1, 1])
  })

  it('stops editing a weight when its edge goes or weights are turned off', () => {
    const store = storeWith('A-B:2 B-C:3')
    store.dispatch(weightEditStarted('e1'))
    expect(selectWeightEditing(store.getState())).toBe('e1')
    store.dispatch(elementsRemoved(['e1']))
    expect(selectWeightEditing(store.getState())).toBeNull()

    store.dispatch(weightEditStarted('e2'))
    store.dispatch(weightedSet(false))
    expect(selectWeightEditing(store.getState())).toBeNull()

    store.dispatch(weightedSet(true))
    store.dispatch(weightEditStarted('e2'))
    store.dispatch(weightEditEnded())
    expect(selectWeightEditing(store.getState())).toBeNull()
  })
})
