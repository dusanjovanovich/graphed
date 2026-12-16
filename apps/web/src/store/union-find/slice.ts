import { createSlice, original, type Draft, type PayloadAction } from '@reduxjs/toolkit'

import {
  addUfElement,
  removeUfElement,
  unionFindPresets,
  unionSets,
  type UfElementId,
  type UfForest,
} from '@graphed/engine'

import { documentLoaded, loadedOf } from '../document/loaded'

// The union-find document: the forest the user builds on /union-find,
// undoable and shareable. Its sets change only by union, so every child
// stays ranked below its parent.

export function starterUnionFind(): UfForest {
  return unionFindPresets[0]!.build()
}

// Reducers only delegate to the engine's pure ops, on the original state,
// so a no-op returns the same object and adds no history.
const base = (draft: Draft<UfForest>): UfForest => original(draft)

export const unionFindSlice = createSlice({
  name: 'document/union-find',
  initialState: starterUnionFind,
  reducers: {
    ufElementAdded: (uf, action: PayloadAction<{ id?: UfElementId }>) =>
      addUfElement(base(uf), action.payload.id),
    ufElementRemoved: (uf, action: PayloadAction<UfElementId>) =>
      removeUfElement(base(uf), action.payload),
    setsJoined: (uf, action: PayloadAction<{ a: UfElementId; b: UfElementId }>) =>
      unionSets(base(uf), action.payload.a, action.payload.b),
  },
  extraReducers: (builder) => {
    builder.addCase(documentLoaded, (uf, action) => loadedOf(action.payload, 'union-find') ?? uf)
  },
})

export const { ufElementAdded, ufElementRemoved, setsJoined } = unionFindSlice.actions

// a forest as the new document
export const unionFindLoaded = (uf: UfForest) =>
  documentLoaded({ kind: 'union-find', structure: uf })

// one of the presets (by id; the first for an unknown one) as the new
// document
export function unionFindPresetLoaded(id: string) {
  const preset = unionFindPresets.find((p) => p.id === id) ?? unionFindPresets[0]!
  return unionFindLoaded(preset.build())
}
