import { createSelector } from '@reduxjs/toolkit'

import { isNodeId } from '@graphed/engine'

import { selectGraphView } from '../document/selectors'
import type { RootState } from '../index'

export const selectSelection = (state: RootState) => state.editor.selection
export const selectInteraction = (state: RootState) => state.editor.interaction
export const selectIsConnecting = (state: RootState) => state.editor.interaction.kind === 'connect'
// the node a new edge starts from, while connecting
export const selectConnectSource = (state: RootState) =>
  state.editor.interaction.kind === 'connect' ? state.editor.interaction.from : null
export const selectRandomSeed = (state: RootState) => state.editor.randomSeed
export const selectWeightEditing = (state: RootState) => state.editor.weightEditing
export const selectKeyEditing = (state: RootState) => state.editor.keyEditing
export const selectIsImporting = (state: RootState) => state.editor.importing

export const selectSelectedNodes = createSelector(selectSelection, (selection) =>
  selection.filter(isNodeId),
)

// the label of the connect source, for the connect-mode prompt
export const selectConnectSourceLabel = createSelector(
  [selectConnectSource, selectGraphView],
  (source, view) => (source ? view.label(source) : null),
)
