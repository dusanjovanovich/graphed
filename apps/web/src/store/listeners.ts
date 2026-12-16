import { createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit'

import type { SafeStorage } from '@graphed/hooks'

import type { AppDispatch, RootState } from './index'
import { savePreferences } from './preferences/persistence'
import { preferencesSlice } from './preferences/slice'

// Side effects live here and nowhere else: reducers stay pure, components
// only dispatch. Each listener reacts to actions and talks to the outside
// world (storage; the share hash is read by features/share).
export function createListeners(storage: SafeStorage) {
  const listeners = createListenerMiddleware()
  const startListening = listeners.startListening.withTypes<RootState, AppDispatch>()

  // persist preferences whenever one changes
  startListening({
    matcher: isAnyOf(...Object.values(preferencesSlice.actions)),
    effect: (_action, api) => savePreferences(storage, api.getState().preferences),
  })

  // playback is added by the Run route (player/playback.ts), so recording
  // traces stays out of the initial bundle

  return listeners
}
