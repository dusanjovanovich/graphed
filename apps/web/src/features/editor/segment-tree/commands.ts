import { Dices, ListOrdered, Pencil, Plus, Sigma, Trash2 } from 'lucide-react'

import {
  isSegItemId,
  randomSegmentTree,
  segItemIndex,
  segItemOf,
  SEG_AGGREGATES,
  SEG_LIMITS,
} from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import {
  aggregateSet,
  segmentTreeLoaded,
  segValueAppended,
  segValueRemoved,
  selectSegmentTree,
} from '@/store/segment-tree'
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

// the one selected value in the array, if exactly one is selected
function selectedItem(state: RootState) {
  const [only, ...rest] = selectSelection(state)
  return rest.length === 0 &&
    isSegItemId(only) &&
    segItemIndex(only) < selectSegmentTree(state).values.length
    ? only
    : undefined
}

export const segmentTreeCommands = {
  // a value at the end of the array (a copy of the last), to type over
  addValue: {
    id: 'add-value',
    structure: 'segment-tree',
    label: m.segmentTreeCommands_add,
    icon: Plus,
    shortcuts: [{ key: 'n' }],
    isEnabled: (s, where) =>
      building(s, where) && selectSegmentTree(s).values.length < SEG_LIMITS.values,
    run(ctx) {
      const { values } = selectSegmentTree(ctx.getState())
      const id = segItemOf(values.length)
      ctx.dispatch(segValueAppended(values.at(-1) ?? 0))
      ctx.dispatch(selectionSet([id]))
      askForKey(ctx, id)
    },
  },

  editValue: {
    id: 'edit-value',
    structure: 'segment-tree',
    label: m.segmentTreeCommands_edit,
    icon: Pencil,
    shortcuts: [{ key: 'F2' }],
    isEnabled: (s, where) => building(s, where) && selectedItem(s) !== undefined,
    run(ctx) {
      const id = selectedItem(ctx.getState())
      if (id) askForKey(ctx, id)
    },
  },

  removeValue: {
    id: 'remove-value',
    structure: 'segment-tree',
    label: m.segmentTreeCommands_remove,
    icon: Trash2,
    shortcuts: [{ key: 'Delete' }, { key: 'Backspace' }],
    isEnabled: (s, where) =>
      building(s, where) && selectedItem(s) !== undefined && selectSegmentTree(s).values.length > 1,
    run({ dispatch, getState }) {
      const id = selectedItem(getState())
      if (id) dispatch(segValueRemoved(segItemIndex(id)))
    },
  },

  segmentTreeFromValues: {
    id: 'segment-tree-from-values',
    structure: 'segment-tree',
    label: m.segmentTreeCommands_fromValues,
    icon: ListOrdered,
    shortcuts: [{ key: 'k' }],
    isEnabled: building,
    run: ({ dispatch }) => dispatch(importOpened()),
  },

  randomValues: {
    id: 'random-values',
    structure: 'segment-tree',
    label: m.segmentTreeCommands_random,
    icon: Dices,
    shortcuts: [{ key: 'r' }],
    isEnabled: building,
    run({ dispatch, getState }) {
      const { aggregate } = selectSegmentTree(getState())
      dispatch(randomSeedAdvanced())
      const tree = randomSegmentTree(selectRandomSeed(getState()))
      dispatch(segmentTreeLoaded({ ...tree, aggregate }))
    },
  },
  // what each node holds of its range: sum, then min, then max
  cycleAggregate: {
    id: 'cycle-aggregate',
    structure: 'segment-tree',
    label: m.segmentTreeCommands_aggregate,
    icon: Sigma,
    isEnabled: building,
    run({ dispatch, getState }) {
      const now = SEG_AGGREGATES.indexOf(selectSegmentTree(getState()).aggregate)
      dispatch(aggregateSet(SEG_AGGREGATES[(now + 1) % SEG_AGGREGATES.length] ?? 'sum'))
    },
  },
} satisfies Record<string, Command>
