// The trie's document: its actions and selectors. Loading this module adds
// the document to the store, so whatever reads or changes a trie imports
// it from here.
import { createTrieView, trieElements } from '@graphed/engine'

import { registerDocument } from '../document/register'
import { trieSlice } from './slice'

export const { select: selectTrie, selectView: selectTrieView } = registerDocument(
  'trie',
  trieSlice.reducer,
  { elements: trieElements, keepKey: 'new' },
  createTrieView,
)

export * from './slice'
