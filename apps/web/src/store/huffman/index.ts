// The Huffman document: its actions and selectors. Loading this module
// adds the document to the store, so whatever reads or changes it imports
// it from here.
import { createSelector } from '@reduxjs/toolkit'

import { createHuffmanView, huffmanTree, huffmanElements } from '@graphed/engine'

import { registerDocument } from '../document/register'
import { huffmanSlice } from './slice'

export const { select: selectHuffman, selectView: selectHuffmanView } = registerDocument(
  'huffman',
  huffmanSlice.reducer,
  { elements: huffmanElements, keepKey: 'new' },
  createHuffmanView,
)

// the tree Run builds from the text, whole (Learn's picture of it)
export const selectHuffmanTreeView = createSelector(selectHuffman, (model) =>
  createHuffmanView(huffmanTree(model)),
)

export * from './slice'
