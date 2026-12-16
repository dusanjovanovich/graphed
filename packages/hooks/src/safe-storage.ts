// A Storage wrapper that never throws. Browsers can refuse storage outright
// (private mode, blocked site data, sandboxed iframes) or fail a write
// (quota). Every call is guarded, and when the real storage is unusable the
// values live in memory for the rest of the session, so the app keeps
// working and the user only loses persistence.

export interface SafeStorage {
  get(key: string): string | null
  // returns false when the value could only be kept in memory
  set(key: string, value: string): boolean
  remove(key: string): void
  // true while the real storage is usable
  readonly persistent: boolean
}

export function createSafeStorage(getStorage: () => Storage | undefined): SafeStorage {
  const memory = new Map<string, string>()
  let persistent = true

  const storage = (): Storage | undefined => {
    if (!persistent) return undefined
    try {
      return getStorage()
    } catch {
      persistent = false
      return undefined
    }
  }

  return {
    get(key) {
      if (memory.has(key)) return memory.get(key) ?? null
      try {
        return storage()?.getItem(key) ?? null
      } catch {
        return null
      }
    },
    set(key, value) {
      try {
        const target = storage()
        if (target) {
          target.setItem(key, value)
          memory.delete(key)
          return true
        }
      } catch {
        // quota exceeded or blocked: fall through to memory
      }
      memory.set(key, value)
      return false
    },
    remove(key) {
      memory.delete(key)
      try {
        storage()?.removeItem(key)
      } catch {
        // nothing to clean up
      }
    },
    get persistent() {
      return persistent
    },
  }
}

export const safeLocalStorage: SafeStorage = createSafeStorage(() =>
  typeof window === 'undefined' ? undefined : window.localStorage,
)
