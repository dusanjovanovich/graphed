import { configureStore, type ThunkAction, type UnknownAction } from '@reduxjs/toolkit'
import { useDispatch, useSelector, useStore } from 'react-redux'

import { safeLocalStorage, type SafeStorage } from '@graphed/hooks'

import { createListeners } from './listeners'
import { loadPreferences } from './preferences/persistence'
import { rootReducer, type RootState } from './root-reducer'

export type { RootState } from './root-reducer'

export interface StoreOptions {
  // where preferences are read from and saved to
  storage?: SafeStorage | undefined
  preloadedState?: Partial<RootState> | undefined
}

export function makeStore({ storage = safeLocalStorage, preloadedState }: StoreOptions = {}) {
  const listeners = createListeners(storage)
  return configureStore({
    reducer: rootReducer,
    preloadedState: { preferences: loadPreferences(storage), ...preloadedState },
    middleware: (getDefault) => getDefault().prepend(listeners.middleware),
    // history snapshots make states large; keep the devtools log short
    devTools: { name: 'graphed', maxAge: 50 },
  })
}

export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']
// an action that needs to read state before deciding what to dispatch
export type AppThunk = ThunkAction<void, RootState, unknown, UnknownAction>

// Components read state only through named selectors (store/*/selectors.ts)
// and change it only by dispatching actions.
export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()
export const useAppStore = useStore.withTypes<AppStore>()
