import {
  ArrowUpDown,
  Dices,
  ListOrdered,
  Network,
  Pencil,
  Plus,
  Trash2,
  Triangle,
} from 'lucide-react'

import {
  type Arity,
  heapified,
  HEAP_LIMITS,
  isHeap,
  isHeapItemId,
  nextHeapItemId,
  randomHeap,
} from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import {
  heapifiedNow,
  aritySet,
  heapLoaded,
  itemRemoved,
  keyAppended,
  orderSet,
  selectHeap,
  selectHeapView,
} from '@/store/heap'
import {
  importOpened,
  randomSeedAdvanced,
  selectionSet,
  selectRandomSeed,
  selectSelection,
} from '@/store/editor'
import type { RootState } from '@/store'

import { askForKey } from '../commands/key-entry'
import { building, type Command } from '../commands/types'

// the one selected heap item, if exactly one is selected
function selectedItem(state: RootState) {
  const [only, ...rest] = selectSelection(state)
  return rest.length === 0 && isHeapItemId(only) ? only : undefined
}

const arities: readonly Arity[] = [2, 3, 4]

export const heapCommands = {
  // a key at the end of the array: one past the largest, to type over
  addKey: {
    id: 'add-key',
    structure: 'heap',
    label: m.heapCommands_add,
    icon: Plus,
    shortcuts: [{ key: 'n' }],
    isEnabled: (s, where) => building(s, where) && selectHeap(s).items.length < HEAP_LIMITS.items,
    run(ctx) {
      const heap = selectHeap(ctx.getState())
      const id = nextHeapItemId(heap)
      const top = Math.max(0, ...heap.items.map((item) => item.key))
      ctx.dispatch(keyAppended({ key: Math.min(HEAP_LIMITS.key, top + 1), id }))
      ctx.dispatch(selectionSet([id]))
      askForKey(ctx, id)
    },
  },

  editHeapKey: {
    id: 'edit-heap-key',
    structure: 'heap',
    label: m.heapCommands_editKey,
    icon: Pencil,
    shortcuts: [{ key: 'F2' }],
    isEnabled: (s, where) => building(s, where) && selectedItem(s) !== undefined,
    run(ctx) {
      const id = selectedItem(ctx.getState())
      if (id) askForKey(ctx, id)
    },
  },

  removeItem: {
    id: 'remove-item',
    structure: 'heap',
    label: m.heapCommands_remove,
    icon: Trash2,
    shortcuts: [{ key: 'Delete' }, { key: 'Backspace' }],
    isEnabled: (s, where) => building(s, where) && selectedItem(s) !== undefined,
    run({ dispatch, getState }) {
      const id = selectedItem(getState())
      if (id) dispatch(itemRemoved(id))
    },
  },

  // the array put in heap order at once (Heapify in Run shows the steps)
  heapifyNow: {
    id: 'heapify-now',
    structure: 'heap',
    label: m.heapCommands_heapify,
    icon: Triangle,
    shortcuts: [{ key: 'h' }],
    isEnabled: (s, where) => building(s, where) && !isHeap(selectHeap(s)),
    run: ({ dispatch }) => dispatch(heapifiedNow()),
  },

  heapFromKeys: {
    id: 'heap-from-keys',
    structure: 'heap',
    label: m.heapCommands_fromKeys,
    icon: ListOrdered,
    shortcuts: [{ key: 'k' }],
    isEnabled: building,
    run: ({ dispatch }) => dispatch(importOpened()),
  },

  randomHeap: {
    id: 'random-heap',
    structure: 'heap',
    label: m.heapCommands_random,
    icon: Dices,
    shortcuts: [{ key: 'r' }],
    isEnabled: building,
    run({ dispatch, getState }) {
      const { order, arity } = selectHeapView(getState())
      dispatch(randomSeedAdvanced())
      // a random heap in this heap's order and arity
      const heap = randomHeap(selectRandomSeed(getState()))
      dispatch(heapLoaded(heapified({ ...heap, order, arity })))
    },
  },
  // min and max, back and forth (the array stays; the banner says if the
  // new order breaks it)
  toggleHeapOrder: {
    id: 'toggle-heap-order',
    structure: 'heap',
    label: m.heapCommands_order,
    icon: ArrowUpDown,
    isEnabled: building,
    run: ({ dispatch, getState }) =>
      dispatch(orderSet(selectHeapView(getState()).order === 'min' ? 'max' : 'min')),
  },

  // children per node, 2 then 3 then 4 and round again
  cycleHeapArity: {
    id: 'cycle-heap-arity',
    structure: 'heap',
    label: m.heapCommands_arity,
    icon: Network,
    isEnabled: building,
    run({ dispatch, getState }) {
      const now = arities.indexOf(selectHeapView(getState()).arity)
      dispatch(aritySet(arities[(now + 1) % arities.length] ?? 2))
    },
  },
} satisfies Record<string, Command>
