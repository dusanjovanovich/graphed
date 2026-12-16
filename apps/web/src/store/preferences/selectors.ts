import type { RootState } from '../index'

export const selectPreferences = (state: RootState) => state.preferences
export const selectPlaybackSpeed = (state: RootState) => state.preferences.playbackSpeed
export const selectDetailedSteps = (state: RootState) => state.preferences.detailedSteps
export const selectCodeLanguage = (state: RootState) => state.preferences.codeLanguage
export const selectPaneWidth = (state: RootState) => state.preferences.paneWidth
export const selectPaneOpen = (state: RootState) => state.preferences.paneOpen
export const selectKeyOpen = (state: RootState) => state.preferences.keyOpen
export const selectSingleKeys = (state: RootState) => state.preferences.singleKeys
