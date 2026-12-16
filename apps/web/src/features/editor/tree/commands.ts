import {
  ArrowDownLeft,
  ArrowDownRight,
  CirclePlus,
  Dices,
  ListOrdered,
  IterationCcw,
  IterationCw,
  PaintBucket,
  Pencil,
  Trash2,
} from 'lucide-react'

import { isTreeNodeId, nextTreeNodeId, randomTree, TREE_LIMITS, type Side } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import {
  childAdded,
  colorCycled,
  rootPlanted,
  rotated,
  selectTree,
  selectTreeView,
  subtreeRemoved,
  treeLoaded,
} from '@/store/tree'
import {
  importOpened,
  keyEditStarted,
  randomSeedAdvanced,
  selectionSet,
  selectRandomSeed,
  selectSelection,
} from '@/store/editor'
import type { RootState } from '@/store'

import { suggestKey } from './suggest-key'
import { building, type Command, type CommandContext } from '../commands/types'

// the one selected tree node, if exactly one is selected
function selectedTreeNode(state: RootState) {
  const [only, ...rest] = selectSelection(state)
  return rest.length === 0 && isTreeNodeId(only) ? only : undefined
}

// a free slot of the selected node on that side, while the tree has room
const freeSlot = (state: RootState, side: Side) => {
  const node = selectedTreeNode(state)
  return (
    node !== undefined &&
    selectTree(state).nodes.length < TREE_LIMITS.nodes &&
    selectTreeView(state).child(node, side) === null
  )
}

// Adds a child in the selected node's empty slot, with a key that keeps
// search order where it can, starts where its parent is (so it moves into
// place), and opens its key for typing.
function addChildAt({ dispatch, getState, canvas }: CommandContext, side: Side) {
  const state = getState()
  const parent = selectedTreeNode(state)
  if (parent === undefined) return
  const id = nextTreeNodeId(selectTree(state))
  const at = canvas.layout.position(parent)
  if (at) canvas.placeHint(id, at)
  dispatch(childAdded({ parent, side, key: suggestKey(selectTreeView(state), parent, side), id }))
  dispatch(selectionSet([id]))
  dispatch(keyEditStarted(id))
}

// A rotation at the selected node needs the child that moves up: the
// right one for a left rotation, the left one for a right rotation.
const canRotate = (state: RootState, direction: Side) => {
  const node = selectedTreeNode(state)
  const up = direction === 'left' ? 'right' : 'left'
  return node !== undefined && selectTreeView(state).child(node, up) !== null
}

function rotateAt({ dispatch, getState }: CommandContext, direction: Side) {
  const id = selectedTreeNode(getState())
  if (id) dispatch(rotated({ id, direction }))
}

export const treeCommands = {
  plantRoot: {
    id: 'plant-root',
    structure: 'tree',
    label: m.treeCommands_root,
    icon: CirclePlus,
    shortcuts: [{ key: 'n' }],
    isEnabled: (s, where) => building(s, where) && selectTree(s).root === null,
    run({ dispatch, getState }) {
      const id = nextTreeNodeId(selectTree(getState()))
      dispatch(rootPlanted({ key: 50, id }))
      dispatch(selectionSet([id]))
      dispatch(keyEditStarted(id))
    },
  },

  addLeft: {
    id: 'add-left',
    structure: 'tree',
    label: m.treeCommands_left,
    icon: ArrowDownLeft,
    shortcuts: [{ key: 'l' }],
    isEnabled: (s, where) => building(s, where) && freeSlot(s, 'left'),
    run: (ctx) => addChildAt(ctx, 'left'),
  },

  addRight: {
    id: 'add-right',
    structure: 'tree',
    label: m.treeCommands_right,
    icon: ArrowDownRight,
    shortcuts: [{ key: 'r' }],
    isEnabled: (s, where) => building(s, where) && freeSlot(s, 'right'),
    run: (ctx) => addChildAt(ctx, 'right'),
  },

  editKey: {
    id: 'edit-key',
    structure: 'tree',
    label: m.treeCommands_editKey,
    icon: Pencil,
    shortcuts: [{ key: 'F2' }],
    isEnabled: (s, where) => building(s, where) && selectedTreeNode(s) !== undefined,
    run({ dispatch, getState }) {
      const node = selectedTreeNode(getState())
      if (node) dispatch(keyEditStarted(node))
    },
  },

  deleteSubtree: {
    id: 'delete-subtree',
    structure: 'tree',
    label: m.treeCommands_delete,
    icon: Trash2,
    shortcuts: [{ key: 'Delete' }, { key: 'Backspace' }],
    isEnabled: (s, where) => building(s, where) && selectedTreeNode(s) !== undefined,
    run({ dispatch, getState }) {
      const node = selectedTreeNode(getState())
      if (node) dispatch(subtreeRemoved(node))
    },
  },

  cycleColor: {
    id: 'cycle-color',
    structure: 'tree',
    label: m.treeCommands_color,
    icon: PaintBucket,
    shortcuts: [{ key: 'c' }],
    isEnabled: (s, where) => building(s, where) && selectedTreeNode(s) !== undefined,
    run({ dispatch, getState }) {
      const node = selectedTreeNode(getState())
      if (node) dispatch(colorCycled(node))
    },
  },

  rotateLeft: {
    id: 'rotate-left',
    structure: 'tree',
    label: m.treeCommands_rotateLeft,
    icon: IterationCcw,
    shortcuts: [{ key: '[' }],
    isEnabled: (s, where) => building(s, where) && canRotate(s, 'left'),
    run: (ctx) => rotateAt(ctx, 'left'),
  },

  rotateRight: {
    id: 'rotate-right',
    structure: 'tree',
    label: m.treeCommands_rotateRight,
    icon: IterationCw,
    shortcuts: [{ key: ']' }],
    isEnabled: (s, where) => building(s, where) && canRotate(s, 'right'),
    run: (ctx) => rotateAt(ctx, 'right'),
  },

  fromKeys: {
    id: 'from-keys',
    structure: 'tree',
    label: m.treeCommands_fromKeys,
    icon: ListOrdered,
    shortcuts: [{ key: 'k' }],
    isEnabled: building,
    run: ({ dispatch }) => dispatch(importOpened()),
  },

  randomTree: {
    id: 'random-tree',
    structure: 'tree',
    label: m.treeCommands_random,
    icon: Dices,
    shortcuts: [{ key: 'r', shift: true }],
    isEnabled: building,
    run({ dispatch, getState }) {
      dispatch(randomSeedAdvanced())
      dispatch(treeLoaded(randomTree(selectRandomSeed(getState()))))
    },
  },
} satisfies Record<string, Command>
