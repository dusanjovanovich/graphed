import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

// Session state of the player: not persisted, not undoable. The algorithm
// itself lives in the URL (/run/:algorithm), so actions name it; a position
// recorded for another algorithm reads as the first step (see selectors).

export type OptionValue = string | number | boolean

export interface PlayerState {
  // the algorithm `index` belongs to, and its structure
  algorithm: string | null
  structure: string | null
  // into the whole trace, minor steps included
  index: number
  playing: boolean
  // what the user picked per algorithm (the start node, ...); stale values
  // fall back to defaults when the trace is recorded
  options: Record<string, Record<string, OptionValue>>
  // a share link's step, taken when Run opens that algorithm next
  opening: { algorithm: string; index: number } | null
}

const initialState: PlayerState = {
  algorithm: null,
  structure: null,
  index: 0,
  playing: false,
  options: {},
  opening: null,
}

// The user acts on an algorithm's run. A pending shared step is dropped:
// the link has been seen, and the next visit to Run starts over.
function own(state: PlayerState, algorithm: string) {
  state.opening = null
  if (state.algorithm === algorithm) return
  state.algorithm = algorithm
  state.index = 0
  state.playing = false
}

export const playerSlice = createSlice({
  name: 'player',
  initialState,
  reducers: {
    // the Run view shows an algorithm: a shared link's step, else the step
    // it was left on (Run stays alive across views), else the first one
    playerOpened(state, action: PayloadAction<{ algorithm: string; structure: string }>) {
      const { algorithm, structure } = action.payload
      state.structure = structure
      if (state.opening?.algorithm === algorithm) state.index = state.opening.index
      else if (state.algorithm !== algorithm) state.index = 0
      state.algorithm = algorithm
      state.opening = null
      state.playing = false
    },
    // a share link: its options, and the step to open at (also right away,
    // for a link opened while Run already shows that algorithm)
    sharedRunOpened(
      state,
      action: PayloadAction<{
        algorithm: string
        structure: string
        options: Record<string, OptionValue>
        index: number
      }>,
    ) {
      const { algorithm, structure, options, index } = action.payload
      state.structure = structure
      state.options[algorithm] = options
      state.algorithm = algorithm
      state.index = Math.max(0, index)
      state.playing = false
      state.opening = { algorithm, index: state.index }
    },
    stepChosen(state, action: PayloadAction<{ algorithm: string; index: number }>) {
      own(state, action.payload.algorithm)
      state.index = Math.max(0, action.payload.index)
    },
    playbackStarted(state, action: PayloadAction<{ algorithm: string }>) {
      own(state, action.payload.algorithm)
      state.playing = true
    },
    playbackPaused(state) {
      state.playing = false
    },
    optionChanged(
      state,
      action: PayloadAction<{ algorithm: string; key: string; value: OptionValue }>,
    ) {
      const { algorithm, key, value } = action.payload
      state.options[algorithm] = { ...state.options[algorithm], [key]: value }
      state.opening = null
      // a new option is a new trace
      if (state.algorithm === algorithm) {
        state.index = 0
        state.playing = false
      }
    },
  },
})

export const {
  playerOpened,
  sharedRunOpened,
  stepChosen,
  playbackStarted,
  playbackPaused,
  optionChanged,
} = playerSlice.actions
