import { createSlice, original, type Draft, type PayloadAction } from '@reduxjs/toolkit'

import {
  addChild,
  cycleColor,
  plantRoot,
  rebuiltBalanced,
  removeSubtree,
  rotate,
  setKey,
  treePresets,
  type BinaryTree,
  type Side,
  type TreeNodeId,
} from '@graphed/engine'

import { documentLoaded, loadedOf } from '../document/loaded'

// The tree document: what the user builds on /tree, undoable and
// shareable.

// the tree the editor starts from: a small search tree
const STARTER_TREE = 'bst'

export function starterTree(): BinaryTree {
  const preset = treePresets.find((p) => p.id === STARTER_TREE) ?? treePresets[0]!
  return preset.build()
}

// Reducers only delegate to the engine's pure ops, on the original state,
// so a no-op returns the same object and adds no history.
const base = (draft: Draft<BinaryTree>): BinaryTree => original(draft)

export const treeSlice = createSlice({
  name: 'document/tree',
  initialState: starterTree,
  reducers: {
    rootPlanted: (t, action: PayloadAction<{ key: number; id?: TreeNodeId }>) =>
      plantRoot(base(t), action.payload.key, action.payload.id),
    childAdded: (
      t,
      action: PayloadAction<{ parent: TreeNodeId; side: Side; key: number; id?: TreeNodeId }>,
    ) => addChild(base(t), action.payload),
    subtreeRemoved: (t, action: PayloadAction<TreeNodeId>) =>
      removeSubtree(base(t), action.payload),
    keySet: (t, action: PayloadAction<{ id: TreeNodeId; key: number }>) =>
      setKey(base(t), action.payload.id, action.payload.key),
    colorCycled: (t, action: PayloadAction<TreeNodeId>) => cycleColor(base(t), action.payload),
    rotated: (t, action: PayloadAction<{ id: TreeNodeId; direction: Side }>) =>
      rotate(base(t), action.payload.id, action.payload.direction),
    // rebuilt from its keys as an AVL or a red-black tree
    rebalanced: (t, action: PayloadAction<'avl' | 'redBlack'>) =>
      rebuiltBalanced(base(t), action.payload),
  },
  extraReducers: (builder) => {
    builder.addCase(documentLoaded, (t, action) => loadedOf(action.payload, 'tree') ?? t)
  },
})

export const { rootPlanted, childAdded, subtreeRemoved, keySet, colorCycled, rotated, rebalanced } =
  treeSlice.actions

// a tree as the new document
export const treeLoaded = (tree: BinaryTree) => documentLoaded({ kind: 'tree', structure: tree })

// one of the tree's presets (by id; the first for an unknown one) as the
// new document
export function treePresetLoaded(id: string) {
  const preset = treePresets.find((p) => p.id === id) ?? treePresets[0]!
  return treeLoaded(preset.build())
}
