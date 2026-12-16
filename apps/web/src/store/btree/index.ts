// The B-tree's document: its actions and selectors. Loading this module
// adds the document to the store, so whatever reads or changes a B-tree
// imports it from here.
import { createBtreeView, btreeElements } from '@graphed/engine'

import { registerDocument } from '../document/register'
import { btreeSlice } from './slice'

export const { select: selectBtree, selectView: selectBtreeView } = registerDocument(
  'btree',
  btreeSlice.reducer,
  { elements: btreeElements, keepKey: 'new' },
  createBtreeView,
)

export * from './slice'
