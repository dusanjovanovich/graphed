// The heap's document: its actions and selectors. Loading this module adds
// the document to the store, so whatever reads or changes a heap imports
// it from here.
import { createHeapView, heapElements } from '@graphed/engine'

import { registerDocument } from '../document/register'
import { heapSlice } from './slice'

export const { select: selectHeap, selectView: selectHeapView } = registerDocument(
  'heap',
  heapSlice.reducer,
  { elements: heapElements, keepKey: 'listed' },
  createHeapView,
)

export * from './slice'
