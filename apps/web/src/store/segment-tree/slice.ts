import { createSlice, original, type Draft, type PayloadAction } from '@reduxjs/toolkit'

import {
  appendSegValue,
  removeSegValue,
  segmentTreePresets,
  setSegAggregate,
  setSegValue,
  type SegAggregate,
  type SegmentTree,
} from '@graphed/engine'

import { documentLoaded, loadedOf } from '../document/loaded'

// The segment-tree document: the values the user edits on /segment-tree
// and what each node holds, undoable and shareable. The tree is worked out
// from them.

export function starterSegmentTree(): SegmentTree {
  return segmentTreePresets[0]!.build()
}

// Reducers only delegate to the engine's pure ops, on the original state,
// so a no-op returns the same object and adds no history.
const base = (draft: Draft<SegmentTree>): SegmentTree => original(draft)

export const segmentTreeSlice = createSlice({
  name: 'document/segment-tree',
  initialState: starterSegmentTree,
  reducers: {
    segValueSet: (t, action: PayloadAction<{ index: number; value: number }>) =>
      setSegValue(base(t), action.payload.index, action.payload.value),
    segValueAppended: (t, action: PayloadAction<number>) => appendSegValue(base(t), action.payload),
    segValueRemoved: (t, action: PayloadAction<number>) => removeSegValue(base(t), action.payload),
    aggregateSet: (t, action: PayloadAction<SegAggregate>) =>
      setSegAggregate(base(t), action.payload),
  },
  extraReducers: (builder) => {
    builder.addCase(documentLoaded, (t, action) => loadedOf(action.payload, 'segment-tree') ?? t)
  },
})

export const { segValueSet, segValueAppended, segValueRemoved, aggregateSet } =
  segmentTreeSlice.actions

// a segment tree as the new document (its values; the tree is worked out)
export const segmentTreeLoaded = (tree: SegmentTree) =>
  documentLoaded({
    kind: 'segment-tree',
    structure: { kind: 'segment-tree', aggregate: tree.aggregate, values: tree.values },
  })

// one of the presets (by id; the first for an unknown one) as the new
// document
export function segmentTreePresetLoaded(id: string) {
  const preset = segmentTreePresets.find((p) => p.id === id) ?? segmentTreePresets[0]!
  return segmentTreeLoaded(preset.build())
}
