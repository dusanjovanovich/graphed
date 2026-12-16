import { createSlice, original, type Draft, type PayloadAction } from '@reduxjs/toolkit'

import { huffmanPresets, setHuffmanText, type Huffman } from '@graphed/engine'

import { documentLoaded, loadedOf } from '../document/loaded'

// The Huffman document: the text the user types on /huffman, undoable and
// shareable. Run builds its tree; the document keeps only the text.

export function starterHuffman(): Huffman {
  return huffmanPresets[0]!.build()
}

// Reducers only delegate to the engine's pure ops, on the original state,
// so a no-op (the same text, or one it can't hold) returns the same object
// and adds no history.
const base = (draft: Draft<Huffman>): Huffman => original(draft)

export const huffmanSlice = createSlice({
  name: 'document/huffman',
  initialState: starterHuffman,
  reducers: {
    textSet: (h, action: PayloadAction<string>) => setHuffmanText(base(h), action.payload),
  },
  extraReducers: (builder) => {
    builder.addCase(documentLoaded, (h, action) => loadedOf(action.payload, 'huffman') ?? h)
  },
})

export const { textSet } = huffmanSlice.actions

// a Huffman document as the new one (its text only: Run builds the tree)
export const huffmanLoaded = (model: Huffman) =>
  documentLoaded({ kind: 'huffman', structure: { kind: 'huffman', text: model.text } })

// one of the presets (by id; the first for an unknown one) as the new
// document
export function huffmanPresetLoaded(id: string) {
  const preset = huffmanPresets.find((p) => p.id === id) ?? huffmanPresets[0]!
  return huffmanLoaded(preset.build())
}
