import { addListener } from '@reduxjs/toolkit'

import type { AppDispatch, RootState } from '../index'
import { selectPlaybackSpeed } from '../preferences/selectors'
import { selectIsPlaying, selectPosition } from './selectors'
import { playbackPaused, playbackStarted } from './slice'
import { stepMoved } from './thunks'

// Playback: one step per tick at the current speed, until paused, the end,
// or anything that stops it (another graph resets the player). A side
// effect like those in ../listeners.ts, but added by the Run route when it
// mounts (dispatch it; the result unsubscribes), so recording traces stays
// in that route's chunk. Adding it twice is a no-op.
export const playbackListening = addListener.withTypes<RootState, AppDispatch>()({
  actionCreator: playbackStarted,
  effect: async ({ payload: { algorithm } }, api) => {
    api.cancelActiveListeners()
    for (;;) {
      // oxlint-disable-next-line no-await-in-loop -- ticks are sequential by design
      await api.delay(1000 / selectPlaybackSpeed(api.getState()))
      if (!selectIsPlaying(api.getState(), algorithm)) return
      api.dispatch(stepMoved(algorithm, 1))
      const { index, total } = selectPosition(api.getState(), algorithm)
      if (index >= total - 1) {
        api.dispatch(playbackPaused())
        return
      }
    }
  },
})
