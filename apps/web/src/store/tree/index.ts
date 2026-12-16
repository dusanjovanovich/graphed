// The tree's document: its actions and selectors. Loading this module adds
// the document to the store, so whatever reads or changes a tree imports
// it from here.
import { createTreeView, treeElements } from '@graphed/engine'

import { registerDocument } from '../document/register'
import { treeSlice } from './slice'

export const { select: selectTree, selectView: selectTreeView } = registerDocument(
  'tree',
  treeSlice.reducer,
  { elements: treeElements, keepKey: 'listed' },
  createTreeView,
)

export * from './slice'
