import { createSafeStorage, type SafeStorage } from '@graphed/hooks'
import { storageKey } from './storage-key'

// The tab's own storage: a reload keeps it, closing the tab forgets it.
export const tabStorage: SafeStorage = createSafeStorage(() =>
  typeof window === 'undefined' ? undefined : window.sessionStorage,
)

// where a tab keeps its structures through a reload
export const SESSION_KEY = storageKey('session')
