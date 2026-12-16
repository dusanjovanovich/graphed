import { describe, expect, it } from 'vitest'

import { bstOf, treeSpec } from '@graphed/engine'
import { createSafeStorage } from '@graphed/hooks'

import { redo, selectCanUndo, selectGraph, undo } from './document'
import { childAdded, keySet, rootPlanted, selectTree, subtreeRemoved, treeLoaded } from './tree'
import { editorOpened, keyEditStarted, selectionSet, selectSelection } from './editor'
import { makeStore } from './index'

const fresh = () => makeStore({ storage: createSafeStorage(() => undefined) })
const spec = (store: ReturnType<typeof fresh>) => treeSpec(selectTree(store.getState()))

describe('the tree document', () => {
  it('builds through the engine ops, with its own undo and redo', () => {
    const store = fresh()
    const graph = selectGraph(store.getState())
    store.dispatch(treeLoaded(bstOf('')))
    store.dispatch(rootPlanted({ key: 5 }))
    store.dispatch(childAdded({ parent: 't1', side: 'left', key: 3 }))
    store.dispatch(keySet({ id: 't2', key: 2 }))
    expect(spec(store)).toBe('5(2,)')
    store.dispatch(undo('tree'))
    expect(spec(store)).toBe('5(3,)')
    store.dispatch(redo('tree'))
    expect(spec(store)).toBe('5(2,)')
    // the graph's history is its own
    expect(selectCanUndo(store.getState(), 'graph')).toBe(false)
    store.dispatch(undo('graph'))
    expect(spec(store)).toBe('5(2,)')
    expect(selectGraph(store.getState())).toBe(graph)
  })

  it('adds no history for an op that changes nothing', () => {
    const store = fresh()
    const before = store.getState().document.tree
    store.dispatch(childAdded({ parent: 't9', side: 'left', key: 1 }))
    expect(store.getState().document.tree).toBe(before)
  })
})

describe('the editor session on a tree', () => {
  it('drops what a delete took away, and the key being edited', () => {
    const store = fresh()
    store.dispatch(editorOpened('tree'))
    store.dispatch(treeLoaded(bstOf('8 4 12 2')))
    store.dispatch(selectionSet(['t4', 'b4']))
    store.dispatch(keyEditStarted('t4'))
    store.dispatch(subtreeRemoved('t2'))
    expect(selectSelection(store.getState())).toEqual([])
    expect(store.getState().editor.keyEditing).toBeNull()
  })

  it('ends when Build opens the graph', () => {
    const store = fresh()
    store.dispatch(editorOpened('tree'))
    store.dispatch(selectionSet(['t1']))
    store.dispatch(editorOpened('graph'))
    expect(selectSelection(store.getState())).toEqual([])
  })
})
