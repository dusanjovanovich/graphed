import { CirclePlus, Dices, Merge, Trash2 } from 'lucide-react'

import { isUfElementId, nextUfElementId, randomUnionFind, UF_LIMITS } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import {
  selectUnionFind,
  selectUnionFindView,
  setsJoined,
  ufElementAdded,
  ufElementRemoved,
  unionFindLoaded,
} from '@/store/union-find'
import { randomSeedAdvanced, selectionSet, selectRandomSeed, selectSelection } from '@/store/editor'
import type { RootState } from '@/store'

import { building, type Command } from '../commands/types'

// the selected elements of the forest
const selectedElements = (state: RootState) =>
  selectSelection(state).filter((id) => isUfElementId(id) && selectUnionFindView(state).has(id))

// two selected elements in two sets: the pair to join
function pairToJoin(state: RootState) {
  const [a, b, ...rest] = selectedElements(state)
  const view = selectUnionFindView(state)
  return a && b && rest.length === 0 && view.root(a) !== view.root(b) ? { a, b } : undefined
}

// the one selected element, if nothing points at it
function removable(state: RootState) {
  const [only, ...rest] = selectedElements(state)
  return only && rest.length === 0 && selectUnionFindView(state).children(only).length === 0
    ? only
    : undefined
}

export const unionFindCommands = {
  // a new element in a set of its own, selected
  addElement: {
    id: 'add-element',
    structure: 'union-find',
    label: m.unionFindCommands_add,
    icon: CirclePlus,
    shortcuts: [{ key: 'n' }],
    isEnabled: (s, where) =>
      building(s, where) && selectUnionFind(s).elements.length < UF_LIMITS.elements,
    run({ dispatch, getState }) {
      const id = nextUfElementId(selectUnionFind(getState()))
      dispatch(ufElementAdded({ id }))
      dispatch(selectionSet([id]))
    },
  },

  removeElement: {
    id: 'remove-element',
    structure: 'union-find',
    label: m.unionFindCommands_remove,
    icon: Trash2,
    shortcuts: [{ key: 'Delete' }, { key: 'Backspace' }],
    isEnabled: (s, where) => building(s, where) && removable(s) !== undefined,
    run({ dispatch, getState }) {
      const id = removable(getState())
      if (id) dispatch(ufElementRemoved(id))
    },
  },

  // the two selected elements' sets joined, by rank
  joinSets: {
    id: 'join-sets',
    structure: 'union-find',
    label: m.unionFindCommands_join,
    icon: Merge,
    shortcuts: [{ key: 'u' }],
    isEnabled: (s, where) => building(s, where) && pairToJoin(s) !== undefined,
    run({ dispatch, getState }) {
      const pair = pairToJoin(getState())
      if (pair) dispatch(setsJoined(pair))
    },
  },

  randomForest: {
    id: 'random-forest',
    structure: 'union-find',
    label: m.unionFindCommands_random,
    icon: Dices,
    shortcuts: [{ key: 'r' }],
    isEnabled: building,
    run({ dispatch, getState }) {
      dispatch(randomSeedAdvanced())
      dispatch(unionFindLoaded(randomUnionFind(selectRandomSeed(getState()))))
    },
  },
} satisfies Record<string, Command>
