import type { NodeId } from '@graphed/engine'

import { edgeAdded } from '../document/slice'
import type { AppThunk } from '../index'
import { selectInteraction } from './selectors'
import { connectSourceSet, selectionSet, selectionToggled } from './slice'

// A click (or Enter) on a node. In connect mode the first node becomes the
// source and the second gets an edge from it; otherwise it selects the node,
// or toggles it with Shift.
export const nodeActivated =
  (id: NodeId, toggle: boolean): AppThunk =>
  (dispatch, getState) => {
    const interaction = selectInteraction(getState())
    if (interaction.kind !== 'connect') {
      dispatch(toggle ? selectionToggled(id) : selectionSet([id]))
    } else if (!interaction.from) {
      dispatch(connectSourceSet(id))
    } else {
      dispatch(edgeAdded({ source: interaction.from, target: id }))
      dispatch(connectSourceSet(null))
    }
  }
