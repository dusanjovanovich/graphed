import { createSlice, original, type Draft, type PayloadAction } from '@reduxjs/toolkit'

import {
  btreeDelete,
  btreeInsert,
  btreePresets,
  setBtreeOrder,
  type Btree,
  type BtreeOrder,
} from '@graphed/engine'

import { documentLoaded, loadedOf } from '../document/loaded'

// The B-tree document: the tree the user builds on /btree, undoable and
// shareable. It changes only through B-tree inserts and deletes, so it is
// always a valid B-tree.

export function starterBtree(): Btree {
  return btreePresets[0]!.build()
}

// Reducers only delegate to the engine's pure ops, on the original state,
// so a no-op (a key already there, or not there to delete) returns the
// same object and adds no history.
const base = (draft: Draft<Btree>): Btree => original(draft)

export const btreeSlice = createSlice({
  name: 'document/btree',
  initialState: starterBtree,
  reducers: {
    keyInserted: (t, action: PayloadAction<number>) => btreeInsert(base(t), action.payload),
    // one or more keys deleted one after another, as one change
    keysDeleted: (t, action: PayloadAction<readonly number[]>) =>
      action.payload.reduce(btreeDelete, base(t)),
    // another order rebuilds the tree from its keys
    btreeOrderSet: (t, action: PayloadAction<BtreeOrder>) => setBtreeOrder(base(t), action.payload),
  },
  extraReducers: (builder) => {
    builder.addCase(documentLoaded, (t, action) => loadedOf(action.payload, 'btree') ?? t)
  },
})

export const { keyInserted, keysDeleted, btreeOrderSet } = btreeSlice.actions

// a B-tree as the new document
export const btreeLoaded = (tree: Btree) => documentLoaded({ kind: 'btree', structure: tree })

// one of the B-tree's presets (by id; the first for an unknown one) as the
// new document
export function btreePresetLoaded(id: string) {
  const preset = btreePresets.find((p) => p.id === id) ?? btreePresets[0]!
  return btreeLoaded(preset.build())
}
