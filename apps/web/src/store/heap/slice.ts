import { createSlice, original, type Draft, type PayloadAction } from '@reduxjs/toolkit'

import {
  heapAppend,
  heapified,
  heapPresets,
  removeHeapItem,
  setHeapArity,
  setHeapKey,
  setHeapOrder,
  type Arity,
  type Heap,
  type HeapItemId,
  type HeapOrder,
} from '@graphed/engine'

import { documentLoaded, loadedOf } from '../document/loaded'

// The heap document: the array the user edits on /heap, undoable and
// shareable. It may break the heap order; Heapify puts it back.

export function starterHeap(): Heap {
  return heapPresets[0]!.build()
}

// Reducers only delegate to the engine's pure ops, on the original state,
// so a no-op returns the same object and adds no history.
const base = (draft: Draft<Heap>): Heap => original(draft)

export const heapSlice = createSlice({
  name: 'document/heap',
  initialState: starterHeap,
  reducers: {
    keyAppended: (h, action: PayloadAction<{ key: number; id?: HeapItemId }>) =>
      heapAppend(base(h), action.payload.key, action.payload.id),
    heapKeySet: (h, action: PayloadAction<{ id: HeapItemId; key: number }>) =>
      setHeapKey(base(h), action.payload.id, action.payload.key),
    itemRemoved: (h, action: PayloadAction<HeapItemId>) => removeHeapItem(base(h), action.payload),
    orderSet: (h, action: PayloadAction<HeapOrder>) => setHeapOrder(base(h), action.payload),
    aritySet: (h, action: PayloadAction<Arity>) => setHeapArity(base(h), action.payload),
    // the array put in heap order, keeping its items
    heapifiedNow: (h) => heapified(base(h)),
  },
  extraReducers: (builder) => {
    builder.addCase(documentLoaded, (h, action) => loadedOf(action.payload, 'heap') ?? h)
  },
})

export const { keyAppended, heapKeySet, itemRemoved, orderSet, aritySet, heapifiedNow } =
  heapSlice.actions

// a heap as the new document
export const heapLoaded = (heap: Heap) => documentLoaded({ kind: 'heap', structure: heap })

// one of the heap's presets (by id; the first for an unknown one) as the
// new document
export function heapPresetLoaded(id: string) {
  const preset = heapPresets.find((p) => p.id === id) ?? heapPresets[0]!
  return heapLoaded(preset.build())
}
