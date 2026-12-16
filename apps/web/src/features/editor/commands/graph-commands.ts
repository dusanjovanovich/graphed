import { ArrowRightLeft, Dices, FileInput, Redo2, Scale, Undo2 } from 'lucide-react'

import { randomGraph } from '@graphed/engine'
import {
  directedSet,
  graphLoaded,
  redo,
  selectCanRedo,
  selectCanUndo,
  selectIsDirected,
  selectIsWeighted,
  undo,
  weightedSet,
} from '@/store/document'
import { importOpened, randomSeedAdvanced, selectRandomSeed } from '@/store/editor'
import { m } from '@/paraglide/messages.js'

import { building, type Command } from './types'

const RANDOM_NODES = 24
// edges per node on average: enough to branch, few enough to read
const RANDOM_DEGREE = 2.6

// Commands that change the whole graph: its history, a new graph, its flags.
export const graphCommands = {
  undo: {
    id: 'undo',
    label: m.commands_undo,
    icon: Undo2,
    shortcuts: [{ key: 'z', mod: true }],
    isEnabled: (s, where) => building(s, where) && selectCanUndo(s, where.structure),
    run: ({ dispatch, structure }) => dispatch(undo(structure)),
  },

  redo: {
    id: 'redo',
    label: m.commands_redo,
    icon: Redo2,
    shortcuts: [
      { key: 'z', mod: true, shift: true },
      { key: 'y', mod: true },
    ],
    isEnabled: (s, where) => building(s, where) && selectCanRedo(s, where.structure),
    run: ({ dispatch, structure }) => dispatch(redo(structure)),
  },

  random: {
    id: 'random',
    structure: 'graph',
    label: m.commands_random,
    icon: Dices,
    shortcuts: [{ key: 'r' }],
    isEnabled: building,
    run({ dispatch, getState }) {
      dispatch(randomSeedAdvanced())
      const state = getState()
      dispatch(
        graphLoaded(
          randomGraph(selectRandomSeed(state), {
            nodes: RANDOM_NODES,
            // a directed graph has twice the pairs to pick from
            density: RANDOM_DEGREE / (RANDOM_NODES - 1) / (selectIsDirected(state) ? 2 : 1),
            directed: selectIsDirected(state),
            weighted: selectIsWeighted(state),
          }),
        ),
      )
    },
  },

  // opens the import dialog (edge list, matrix, JSON)
  import: {
    id: 'import',
    structure: 'graph',
    label: m.commands_import,
    icon: FileInput,
    shortcuts: [{ key: 'i' }],
    isEnabled: building,
    run: ({ dispatch }) => void dispatch(importOpened()),
  },

  toggleDirected: {
    id: 'toggle-directed',
    structure: 'graph',
    label: m.commands_directed,
    icon: ArrowRightLeft,
    shortcuts: [{ key: 'd' }],
    isEnabled: building,
    isActive: selectIsDirected,
    run: ({ dispatch, getState }) => dispatch(directedSet(!selectIsDirected(getState()))),
  },

  toggleWeighted: {
    id: 'toggle-weighted',
    structure: 'graph',
    label: m.commands_weighted,
    icon: Scale,
    shortcuts: [{ key: 'w' }],
    isEnabled: building,
    isActive: selectIsWeighted,
    run: ({ dispatch, getState }) => dispatch(weightedSet(!selectIsWeighted(getState()))),
  },
} satisfies Record<string, Command>
