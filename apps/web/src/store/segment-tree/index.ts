// The segment tree's document: its actions and selectors. Loading this
// module adds the document to the store, so whatever reads or changes it
// imports it from here.
import { createSegmentTreeView, segmentTreeElements } from '@graphed/engine'

import { registerDocument } from '../document/register'
import { segmentTreeSlice } from './slice'

export const { select: selectSegmentTree, selectView: selectSegmentTreeView } = registerDocument(
  'segment-tree',
  segmentTreeSlice.reducer,
  { elements: segmentTreeElements, keepKey: 'listed' },
  createSegmentTreeView,
)

export * from './slice'
