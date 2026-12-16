import { useSyncExternalStore } from 'react'

import { getLocale, subscribeLocale } from './locale'

// The current locale; re-renders when it changes.
export function useLocale() {
  return useSyncExternalStore(subscribeLocale, getLocale, getLocale)
}
