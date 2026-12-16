import { z } from 'zod/mini'

import { type SafeStorage } from '@graphed/hooks'
import { storageKey } from '@/lib/storage-key'

import { defaultPreferences, preferencesSchema, type PreferencesState } from './slice'

// Bump the version when the stored shape changes; the first time that
// happens, read the old key here and carry its values over.
const VERSION = 1
export const PREFERENCES_KEY = storageKey('preferences', VERSION)

// Reading is forgiving field by field: a bad or missing value falls back to
// its default without discarding the others.
const storedSchema = z.catch(
  z.object({
    playbackSpeed: z.catch(preferencesSchema.shape.playbackSpeed, defaultPreferences.playbackSpeed),
    detailedSteps: z.catch(preferencesSchema.shape.detailedSteps, defaultPreferences.detailedSteps),
    codeLanguage: z.catch(preferencesSchema.shape.codeLanguage, defaultPreferences.codeLanguage),
    paneWidth: z.catch(preferencesSchema.shape.paneWidth, defaultPreferences.paneWidth),
    paneOpen: z.catch(preferencesSchema.shape.paneOpen, defaultPreferences.paneOpen),
    keyOpen: z.catch(preferencesSchema.shape.keyOpen, defaultPreferences.keyOpen),
    singleKeys: z.catch(preferencesSchema.shape.singleKeys, defaultPreferences.singleKeys),
  }),
  defaultPreferences,
)

// the stored JSON, or undefined when there is none or it doesn't parse
function readStored(storage: SafeStorage): unknown {
  const raw = storage.get(PREFERENCES_KEY)
  if (raw === null) return undefined
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}

// Stored preferences, or the defaults for anything missing or invalid.
// Never throws.
export const loadPreferences = (storage: SafeStorage): PreferencesState =>
  storedSchema.parse(readStored(storage))

export const savePreferences = (storage: SafeStorage, preferences: PreferencesState): void =>
  void storage.set(PREFERENCES_KEY, JSON.stringify(preferences))
