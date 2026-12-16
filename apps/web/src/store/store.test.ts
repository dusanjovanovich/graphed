import { describe, expect, expectTypeOf, it } from 'vitest'

import { graphOf, graphPresets } from '@graphed/engine'
import { createSafeStorage } from '@graphed/hooks'

import {
  directedSet,
  documentLoaded,
  edgeAdded,
  elementsRemoved,
  graphLoaded,
  loadDocument,
  nodeAdded,
  nodeRelabeled,
  redo,
  selectCanRedo,
  selectCanUndo,
  selectGraph,
  undo,
} from './document'
import { structureKinds } from '@/routing'

import {
  connectModeEntered,
  editorOpened,
  importOpened,
  selectIsImporting,
  connectModeExited,
  connectSourceSet,
  selectConnectSource,
  selectIsConnecting,
  selectionSet,
  selectSelection,
  selectionToggled,
} from './editor'
import { makeStore, type RootState } from './index'
import {
  codeLanguageChanged,
  detailedStepsToggled,
  PREFERENCES_KEY,
  playbackSpeedChanged,
  keyToggled,
  paneToggled,
  paneWidthChanged,
  preferencesReset,
  selectPreferences,
} from './preferences'
import type { RootStateShape } from './root-reducer'

// an isolated, in-memory storage per test
const memoryStorage = () => createSafeStorage(() => undefined)

describe('state shape', () => {
  it('is exactly the documented kinds of state', () => {
    expectTypeOf<RootState>().toEqualTypeOf<RootStateShape>()
    expect(Object.keys(makeStore({ storage: memoryStorage() }).getState())).toEqual([
      'document',
      'editor',
      'player',
      'preferences',
    ])
  })

  it("keeps the graph's document from the start, and another's once its module loads", async () => {
    const store = makeStore({ storage: memoryStorage() })
    expect(Object.keys(store.getState().document)).toEqual(['graph'])
    await Promise.all(structureKinds.map(loadDocument))
    store.dispatch({ type: 'any' })
    expect(Object.keys(store.getState().document).toSorted()).toEqual(
      [...structureKinds].toSorted(),
    )
  })
})

describe('the editor session', () => {
  it('belongs to one structure: opening it again keeps it', () => {
    const store = makeStore({ storage: memoryStorage() })
    store.dispatch(selectionSet(['n1']))
    store.dispatch(connectModeEntered('n1'))
    store.dispatch(editorOpened('graph'))
    expect(selectSelection(store.getState())).toEqual(['n1'])
    expect(selectIsConnecting(store.getState())).toBe(true)
  })

  it('closes an open import dialog when another structure opens', () => {
    const store = makeStore({ storage: memoryStorage() })
    store.dispatch(editorOpened('tree'))
    store.dispatch(importOpened())
    store.dispatch(editorOpened('tree'))
    expect(selectIsImporting(store.getState())).toBe(true)
    store.dispatch(editorOpened('heap'))
    expect(selectIsImporting(store.getState())).toBe(false)
  })
})

describe('document', () => {
  it('starts with the large Tree preset and no history', () => {
    const store = makeStore({ storage: memoryStorage() })
    expect(selectGraph(store.getState())).toEqual(
      graphPresets.find((p) => p.id === 'tree-large')!.build(),
    )
    expect(selectGraph(store.getState()).nodes).toHaveLength(21)
    expect(selectCanUndo(store.getState(), 'graph')).toBe(false)
  })

  it('edits through the engine ops, with undo and redo', () => {
    const store = makeStore({ storage: memoryStorage() })
    store.dispatch(graphLoaded(graphOf('A-B')))
    store.dispatch(nodeAdded({}))
    store.dispatch(edgeAdded({ source: 'n2', target: 'n3' }))
    store.dispatch(nodeRelabeled({ id: 'n3', label: 'Z' }))
    store.dispatch(directedSet(true))
    expect(selectGraph(store.getState())).toEqual(graphOf('A-B B-Z', { directed: true }))

    store.dispatch(undo('graph'))
    store.dispatch(undo('graph'))
    expect(selectGraph(store.getState()).nodes.map((n) => n.label)).toEqual(['A', 'B', 'C'])
    store.dispatch(redo('graph'))
    expect(selectGraph(store.getState()).nodes.map((n) => n.label)).toEqual(['A', 'B', 'Z'])
    expect(selectCanRedo(store.getState(), 'graph')).toBe(true)
  })

  it('names actions as past-tense events of their domain', () => {
    expect(nodeAdded({}).type).toBe('document/nodeAdded')
    expect(selectionSet([]).type).toBe('editor/selectionSet')
    expect(playbackSpeedChanged(2).type).toBe('preferences/playbackSpeedChanged')
  })

  it('adds no history entry for a no-op', () => {
    const store = makeStore({ storage: memoryStorage() })
    const before = store.getState().document
    store.dispatch(edgeAdded({ source: 'n1', target: 'n99' }))
    store.dispatch(nodeRelabeled({ id: 'n1', label: 'B' }))
    expect(store.getState().document).toBe(before)
  })

  it('makes loading a graph undoable', () => {
    const store = makeStore({ storage: memoryStorage() })
    const tree = selectGraph(store.getState())
    store.dispatch(graphLoaded(graphOf('X-Y')))
    store.dispatch(undo('graph'))
    expect(selectGraph(store.getState())).toBe(tree)
  })

  it('loads any document through one action, which clears what referred to the old one', () => {
    const store = makeStore({ storage: memoryStorage() })
    store.dispatch(selectionSet(['n1']))
    store.dispatch(connectModeEntered(null))
    const graph = graphOf('X-Y')
    store.dispatch(documentLoaded({ kind: 'graph', structure: graph }))
    expect(selectGraph(store.getState())).toBe(graph)
    expect(selectSelection(store.getState())).toEqual([])
    expect(selectIsConnecting(store.getState())).toBe(false)
    // graphLoaded is the same action, for graphs
    expect(graphLoaded(graph)).toEqual(documentLoaded({ kind: 'graph', structure: graph }))
  })
})

describe('editor', () => {
  it('connects through an explicit interaction mode', () => {
    const store = makeStore({ storage: memoryStorage() })
    // a source can't be set outside connect mode
    store.dispatch(connectSourceSet('n1'))
    expect(selectIsConnecting(store.getState())).toBe(false)

    store.dispatch(connectModeEntered(null))
    store.dispatch(connectSourceSet('n2'))
    expect(selectConnectSource(store.getState())).toBe('n2')
    store.dispatch(connectModeExited())
    expect(store.getState().editor.interaction).toEqual({ kind: 'select' })
  })

  it('prunes the selection and the connect source when elements disappear', () => {
    const store = makeStore({ storage: memoryStorage() })
    store.dispatch(graphLoaded(graphOf('A-B B-C')))
    store.dispatch(selectionSet(['n1', 'e1', 'n3']))
    store.dispatch(connectModeEntered('n1'))
    store.dispatch(elementsRemoved(['n1']))
    expect(store.getState().editor.selection).toEqual(['n3'])
    expect(store.getState().editor.interaction).toEqual({ kind: 'connect', from: null })

    store.dispatch(selectionToggled('n2'))
    store.dispatch(undo('graph'))
    expect(store.getState().editor.selection).toEqual(['n3', 'n2'])
  })

  it('resets the interaction when a graph is loaded', () => {
    const store = makeStore({ storage: memoryStorage() })
    store.dispatch(selectionSet(['n1']))
    store.dispatch(connectModeEntered('n1'))
    store.dispatch(graphLoaded(graphOf('A-B')))
    expect(store.getState().editor).toMatchObject({
      selection: [],
      interaction: { kind: 'select' },
    })
  })
})

describe('preferences', () => {
  it('starts from defaults and persists every change', () => {
    const storage = memoryStorage()
    const store = makeStore({ storage })
    expect(selectPreferences(store.getState())).toEqual({
      playbackSpeed: 1,
      detailedSteps: false,
      codeLanguage: 'pseudocode',
      paneWidth: 384,
      paneOpen: true,
      keyOpen: true,
      singleKeys: true,
    })
    store.dispatch(playbackSpeedChanged(2))
    store.dispatch(detailedStepsToggled())
    store.dispatch(codeLanguageChanged('python'))
    store.dispatch(paneWidthChanged(400.4))
    store.dispatch(paneToggled())
    store.dispatch(keyToggled())
    expect(JSON.parse(storage.get(PREFERENCES_KEY)!)).toEqual({
      playbackSpeed: 2,
      detailedSteps: true,
      codeLanguage: 'python',
      paneWidth: 400,
      paneOpen: false,
      keyOpen: false,
      singleKeys: true,
    })
    // a new store (a reload) picks them up
    expect(selectPreferences(makeStore({ storage }).getState()).playbackSpeed).toBe(2)
  })

  it('clamps the speed and resets', () => {
    const store = makeStore({ storage: memoryStorage() })
    store.dispatch(playbackSpeedChanged(99))
    expect(store.getState().preferences.playbackSpeed).toBe(4)
    store.dispatch(paneWidthChanged(9999))
    expect(store.getState().preferences.paneWidth).toBe(640)
    store.dispatch(preferencesReset())
    expect(store.getState().preferences.playbackSpeed).toBe(1)
  })

  it('ignores corrupt data and keeps valid fields of partly bad data', () => {
    const storage = memoryStorage()
    storage.set(PREFERENCES_KEY, '{nope')
    expect(selectPreferences(makeStore({ storage }).getState()).playbackSpeed).toBe(1)
    storage.set(
      PREFERENCES_KEY,
      JSON.stringify({
        playbackSpeed: 50,
        detailedSteps: true,
        codeLanguage: 'cobol',
        paneWidth: 10,
        paneOpen: false,
      }),
    )
    expect(selectPreferences(makeStore({ storage }).getState())).toEqual({
      playbackSpeed: 1,
      detailedSteps: true,
      codeLanguage: 'pseudocode',
      paneWidth: 384,
      paneOpen: false,
      // not in what an earlier visit stored: their defaults
      keyOpen: true,
      singleKeys: true,
    })
  })

  it('reads back C++ as the code language', () => {
    const storage = memoryStorage()
    makeStore({ storage }).dispatch(codeLanguageChanged('cpp'))
    expect(selectPreferences(makeStore({ storage }).getState()).codeLanguage).toBe('cpp')
  })
})
