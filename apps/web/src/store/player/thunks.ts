import type { AppThunk } from '../index'
import { PLAYBACK_SPEEDS, playbackSpeedChanged } from '../preferences/slice'
import { selectPlaybackSpeed } from '../preferences/selectors'
import { selectIsPlaying, selectPosition, selectVisibleSteps } from './selectors'
import { playbackPaused, playbackStarted, stepChosen } from './slice'

// Moves to a visible step (an index into the timeline, not the trace).
export const stepScrubbed =
  (algorithm: string, visibleIndex: number): AppThunk =>
  (dispatch, getState) => {
    const visible = selectVisibleSteps(getState(), algorithm)
    const clamped = Math.min(Math.max(0, visibleIndex), visible.length - 1)
    const index = visible[clamped]
    if (index !== undefined) dispatch(stepChosen({ algorithm, index }))
  }

export const stepMoved =
  (algorithm: string, by: number): AppThunk =>
  (dispatch, getState) =>
    dispatch(stepScrubbed(algorithm, selectPosition(getState(), algorithm).index + by))

export const stepToStart = (algorithm: string): AppThunk => stepScrubbed(algorithm, 0)

export const stepToEnd =
  (algorithm: string): AppThunk =>
  (dispatch, getState) =>
    dispatch(stepScrubbed(algorithm, selectPosition(getState(), algorithm).total - 1))

// Play from here, or from the start when at the end; pause when playing.
// The ticking itself is a listener (../listeners.ts).
export const playbackToggled =
  (algorithm: string): AppThunk =>
  (dispatch, getState) => {
    const state = getState()
    if (selectIsPlaying(state, algorithm)) {
      dispatch(playbackPaused())
      return
    }
    const { index, total } = selectPosition(state, algorithm)
    if (total < 2) return
    if (index >= total - 1) dispatch(stepToStart(algorithm))
    dispatch(playbackStarted({ algorithm }))
  }

// [ and ] step through the speeds (steps per second)
export const speedStepped =
  (by: 1 | -1): AppThunk =>
  (dispatch, getState) => {
    const speed = selectPlaybackSpeed(getState())
    const at = PLAYBACK_SPEEDS.findIndex((s) => s >= speed)
    const from = at === -1 ? PLAYBACK_SPEEDS.length - 1 : at
    const next = PLAYBACK_SPEEDS[Math.min(PLAYBACK_SPEEDS.length - 1, Math.max(0, from + by))]
    if (next !== undefined) dispatch(playbackSpeedChanged(next))
  }
