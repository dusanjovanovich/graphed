import { Dices, Layers, ListOrdered, Plus, Trash2 } from 'lucide-react'

import {
  BTREE_LIMITS,
  BTREE_ORDERS,
  btreeKeyCount,
  isBtreeNodeId,
  randomBtree,
  setBtreeOrder,
} from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import {
  btreeLoaded,
  btreeOrderSet,
  keysDeleted,
  selectBtree,
  selectBtreeView,
} from '@/store/btree'
import {
  importOpened,
  NEW_KEY,
  randomSeedAdvanced,
  selectRandomSeed,
  selectSelection,
} from '@/store/editor'
import type { RootState } from '@/store'

import { askForKey } from '../commands/key-entry'
import { building, type Command } from '../commands/types'

// the one selected B-tree node, if exactly one is selected
function selectedBtreeNode(state: RootState) {
  const [only, ...rest] = selectSelection(state)
  return rest.length === 0 && isBtreeNodeId(only) && selectBtreeView(state).has(only)
    ? only
    : undefined
}

export const btreeCommands = {
  // the cursor in the inspector's field for a key to insert
  insertKey: {
    id: 'insert-key',
    structure: 'btree',
    label: m.btreeCommands_insert,
    icon: Plus,
    shortcuts: [{ key: 'n' }],
    isEnabled: (s, where) =>
      building(s, where) && btreeKeyCount(selectBtree(s)) < BTREE_LIMITS.keys,
    run: (ctx) => askForKey(ctx, NEW_KEY),
  },

  // the selected node's keys deleted, one B-tree delete after another
  deleteNodeKeys: {
    id: 'delete-node-keys',
    structure: 'btree',
    label: m.btreeCommands_delete,
    icon: Trash2,
    shortcuts: [{ key: 'Delete' }, { key: 'Backspace' }],
    isEnabled: (s, where) => building(s, where) && selectedBtreeNode(s) !== undefined,
    run({ dispatch, getState }) {
      const state = getState()
      const id = selectedBtreeNode(state)
      if (id) dispatch(keysDeleted(selectBtreeView(state).keys(id)))
    },
  },

  btreeFromKeys: {
    id: 'btree-from-keys',
    structure: 'btree',
    label: m.btreeCommands_fromKeys,
    icon: ListOrdered,
    shortcuts: [{ key: 'k' }],
    isEnabled: building,
    run: ({ dispatch }) => dispatch(importOpened()),
  },

  randomBtree: {
    id: 'random-btree',
    structure: 'btree',
    label: m.btreeCommands_random,
    icon: Dices,
    shortcuts: [{ key: 'r' }],
    isEnabled: building,
    run({ dispatch, getState }) {
      const { order } = selectBtree(getState())
      dispatch(randomSeedAdvanced())
      // a random tree in this tree's order
      dispatch(btreeLoaded(setBtreeOrder(randomBtree(selectRandomSeed(getState())), order)))
    },
  },
  // the order, through the choices and round again (it rebuilds the tree
  // from its keys)
  cycleBtreeOrder: {
    id: 'cycle-btree-order',
    structure: 'btree',
    label: m.btreeCommands_order,
    icon: Layers,
    isEnabled: building,
    run({ dispatch, getState }) {
      const now = BTREE_ORDERS.indexOf(selectBtree(getState()).order)
      dispatch(btreeOrderSet(BTREE_ORDERS[(now + 1) % BTREE_ORDERS.length] ?? 3))
    },
  },
} satisfies Record<string, Command>
