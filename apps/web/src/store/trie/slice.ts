import { createSlice, original, type Draft, type PayloadAction } from '@reduxjs/toolkit'

import { addWord, removeWord, triePresets, type Trie } from '@graphed/engine'

import { documentLoaded, loadedOf } from '../document/loaded'

// The trie document: the words the user builds on /trie, undoable and
// shareable. Any list of words is a trie.

export function starterTrie(): Trie {
  return triePresets[0]!.build()
}

// Reducers only delegate to the engine's pure ops, on the original state,
// so a no-op (a word already there, or not there to remove) returns the
// same object and adds no history.
const base = (draft: Draft<Trie>): Trie => original(draft)

export const trieSlice = createSlice({
  name: 'document/trie',
  initialState: starterTrie,
  reducers: {
    wordAdded: (t, action: PayloadAction<string>) => addWord(base(t), action.payload),
    wordRemoved: (t, action: PayloadAction<string>) => removeWord(base(t), action.payload),
  },
  extraReducers: (builder) => {
    builder.addCase(documentLoaded, (t, action) => loadedOf(action.payload, 'trie') ?? t)
  },
})

export const { wordAdded, wordRemoved } = trieSlice.actions

// a trie as the new document
export const trieLoaded = (trie: Trie) => documentLoaded({ kind: 'trie', structure: trie })

// one of the trie's presets (by id; the first for an unknown one) as the
// new document
export function triePresetLoaded(id: string) {
  const preset = triePresets.find((p) => p.id === id) ?? triePresets[0]!
  return trieLoaded(preset.build())
}
