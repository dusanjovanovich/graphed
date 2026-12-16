import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { z } from 'zod/mini'

// App preferences: per device, persisted (see ../listeners.ts), never
// undoable. The design-system's own preference (the theme) lives in
// @graphed/ui, which can't depend on this store.

// the player's speeds, slowest first: the speed menu lists them, [ and ]
// step through them, and a stored speed must lie within them
export const PLAYBACK_SPEEDS = [0.25, 0.5, 1, 2, 4] as const
const SPEED_MIN = PLAYBACK_SPEEDS[0]
const SPEED_MAX = PLAYBACK_SPEEDS.at(-1) ?? SPEED_MIN

// the side pane's width in px: Build's inspector, Run's state and code
export const PANE_WIDTH = { min: 280, max: 640, initial: 384 } as const

// what the Code tab shows: the pseudocode, or a real implementation
const codeLanguages = ['pseudocode', 'typescript', 'python', 'cpp'] as const
export type CodeLanguage = (typeof codeLanguages)[number]

export const preferencesSchema = z.object({
  // steps per second while playing
  playbackSpeed: z.number().check(z.gte(SPEED_MIN), z.lte(SPEED_MAX)),
  // show minor steps in the timeline
  detailedSteps: z.boolean(),
  codeLanguage: z.enum(codeLanguages),
  paneWidth: z.number().check(z.gte(PANE_WIDTH.min), z.lte(PANE_WIDTH.max)),
  // the side pane is shown (desktop; phones open it as a sheet)
  paneOpen: z.boolean(),
  // Run's key to the canvas is unfolded
  keyOpen: z.boolean(),
  // shortcuts that are one character alone (N, E, ?) act; off for people
  // whose speech input types such characters
  singleKeys: z.boolean(),
})

export type PreferencesState = z.infer<typeof preferencesSchema>

export const defaultPreferences: PreferencesState = {
  playbackSpeed: 1,
  detailedSteps: false,
  codeLanguage: 'pseudocode',
  paneWidth: PANE_WIDTH.initial,
  paneOpen: true,
  keyOpen: true,
  singleKeys: true,
}

export const preferencesSlice = createSlice({
  name: 'preferences',
  initialState: defaultPreferences,
  reducers: {
    playbackSpeedChanged(state, action: PayloadAction<number>) {
      state.playbackSpeed = Math.min(SPEED_MAX, Math.max(SPEED_MIN, action.payload))
    },
    detailedStepsToggled(state) {
      state.detailedSteps = !state.detailedSteps
    },
    codeLanguageChanged(state, action: PayloadAction<CodeLanguage>) {
      state.codeLanguage = action.payload
    },
    paneWidthChanged(state, action: PayloadAction<number>) {
      state.paneWidth = Math.min(
        PANE_WIDTH.max,
        Math.max(PANE_WIDTH.min, Math.round(action.payload)),
      )
    },
    paneToggled(state) {
      state.paneOpen = !state.paneOpen
    },
    keyToggled(state) {
      state.keyOpen = !state.keyOpen
    },
    singleKeysToggled(state) {
      state.singleKeys = !state.singleKeys
    },
    preferencesReset: () => defaultPreferences,
  },
})

export const {
  keyToggled,
  singleKeysToggled,
  playbackSpeedChanged,
  detailedStepsToggled,
  codeLanguageChanged,
  paneWidthChanged,
  paneToggled,
  preferencesReset,
} = preferencesSlice.actions
