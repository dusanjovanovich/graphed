// The union-find document: its actions and selectors. Loading this module
// adds the document to the store, so whatever reads or changes a forest
// imports it from here.
import { createUnionFindView, unionFindElements } from '@graphed/engine'

import { registerDocument } from '../document/register'
import { unionFindSlice } from './slice'

export const { select: selectUnionFind, selectView: selectUnionFindView } = registerDocument(
  'union-find',
  unionFindSlice.reducer,
  { elements: unionFindElements, keepKey: 'none' },
  createUnionFindView,
)

export * from './slice'
