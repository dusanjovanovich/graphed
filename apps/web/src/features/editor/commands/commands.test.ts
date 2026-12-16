import { describe, expect, it } from 'vitest'

import { structureKinds } from '@/routing'
import { makeStore } from '@/store'
import { nodeAdded } from '@/store/document'
import { selectionSet } from '@/store/editor'

import { btreeCommands } from '../btree/commands'
import { heapCommands } from '../heap/commands'
import { huffmanCommands } from '../huffman/commands'
import { segmentTreeCommands } from '../segment-tree/commands'
import { treeCommands } from '../tree/commands'
import { trieCommands } from '../trie/commands'
import { unionFindCommands } from '../union-find/commands'
import { commands, coreCommands, isEnabled, type Command } from '.'

// every structure's commands: every Build's and each structure's own
const allCommands: readonly Command[] = [
  ...coreCommands,
  ...Object.values(treeCommands),
  ...Object.values(heapCommands),
  ...Object.values(btreeCommands),
  ...Object.values(trieCommands),
  ...Object.values(huffmanCommands),
  ...Object.values(unionFindCommands),
  ...Object.values(segmentTreeCommands),
]

describe('command availability', () => {
  it('enables editing only in the Build view', () => {
    const store = makeStore()
    expect(
      isEnabled(commands.addNode, store.getState(), { view: 'build', structure: 'graph' }),
    ).toBe(true)
    expect(isEnabled(commands.addNode, store.getState(), { view: 'run', structure: 'graph' })).toBe(
      false,
    )
    expect(isEnabled(commands.addNode, store.getState(), { view: null, structure: 'graph' })).toBe(
      false,
    )
    expect(isEnabled(commands.fit, store.getState(), { view: 'run', structure: 'graph' })).toBe(
      true,
    )
  })

  it("keeps a structure's own commands to that structure", () => {
    const state = makeStore().getState()
    // a structure the app doesn't have yet stands in for another one
    const elsewhere = { view: 'build', structure: 'other' as never } as const
    for (const command of [
      commands.addNode,
      commands.connect,
      commands.random,
      commands.tidyTree,
      commands.releasePins,
    ])
      expect(isEnabled(command, state, elsewhere)).toBe(false)
    expect(isEnabled(commands.fit, state, elsewhere)).toBe(true)
  })

  it('follows the selection and the history', () => {
    const store = makeStore()
    expect(
      isEnabled(commands.delete, store.getState(), { view: 'build', structure: 'graph' }),
    ).toBe(false)
    expect(isEnabled(commands.undo, store.getState(), { view: 'build', structure: 'graph' })).toBe(
      false,
    )
    store.dispatch(selectionSet(['n1']))
    store.dispatch(nodeAdded({}))
    expect(
      isEnabled(commands.delete, store.getState(), { view: 'build', structure: 'graph' }),
    ).toBe(true)
    expect(isEnabled(commands.undo, store.getState(), { view: 'build', structure: 'graph' })).toBe(
      true,
    )
    expect(isEnabled(commands.redo, store.getState(), { view: 'build', structure: 'graph' })).toBe(
      false,
    )
  })

  it('binds no shortcut to two commands of one structure', () => {
    // a structure's own commands may share keys with another structure's
    for (const kind of structureKinds) {
      const seen = new Set<string>()
      for (const command of allCommands) {
        if (command.structure !== undefined && command.structure !== kind) continue
        for (const s of command.shortcuts ?? []) {
          const id = `${s.key.toLowerCase()}|${Boolean(s.mod)}|${Boolean(s.shift)}`
          expect([...seen]).not.toContain(id)
          seen.add(id)
        }
      }
    }
  })
})
