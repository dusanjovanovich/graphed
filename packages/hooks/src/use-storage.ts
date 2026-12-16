import { useCallback, useMemo, useSyncExternalStore } from 'react'

import { useLatest } from './use-latest'
import { safeLocalStorage, type SafeStorage } from './safe-storage'

export interface StorageOptions<T> {
  // turn the stored value into T; return undefined to reject it (wrong
  // shape, old version). Works with zod: (v) => schema.safeParse(v).data
  parse?: ((value: unknown) => T | undefined) | undefined
}

export type SetStoredValue<T> = (next: T | ((previous: T) => T)) => void

// Same-tab subscribers per storage and key. Other tabs are reached through
// the browser's `storage` event.
const listeners = new Map<SafeStorage, Map<string, Set<() => void>>>()

function subscribers(storage: SafeStorage, key: string): Set<() => void> {
  let byKey = listeners.get(storage)
  if (!byKey) listeners.set(storage, (byKey = new Map()))
  let set = byKey.get(key)
  if (!set) byKey.set(key, (set = new Set()))
  return set
}

function notify(storage: SafeStorage, key: string) {
  for (const listener of subscribers(storage, key)) listener()
}

// a module constant, so it's never one of the hooks' dependencies
const storage: SafeStorage = safeLocalStorage

// Stored values are data, never functions, so a function is an updater.
function isUpdater<T>(next: T | ((previous: T) => T)): next is (previous: T) => T {
  return typeof next === 'function'
}

// The stored string as a T, or `initial` when it's missing, unparsable or
// rejected. Outside the hook, so the try/catch doesn't stop the compiler.
function decode<T>(raw: string | null, initial: T, parse: StorageOptions<T>['parse']): T {
  if (raw === null) return initial
  try {
    const decoded: unknown = JSON.parse(raw)
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- without a parser the caller vouches for the shape
    const parsed = parse ? parse(decoded) : (decoded as T)
    return parsed === undefined ? initial : parsed
  } catch {
    return initial
  }
}

// A JSON value in localStorage that stays in sync across components and
// tabs. Reads never throw: missing, unparsable or rejected values fall back
// to `initial`. Writes that the browser refuses are kept in memory.
export function useLocalStorage<T>(
  key: string,
  initial: T,
  { parse }: StorageOptions<T> = {},
): readonly [T, SetStoredValue<T>] {
  // The value must change only with the stored string, whatever the caller
  // passes as `initial` and `parse`; the compiler would track those too, so
  // this hook keeps its hand-written memoization.
  'use no memo'
  const subscribe = useCallback(
    (onChange: () => void) => {
      const local = subscribers(storage, key)
      local.add(onChange)
      const onStorage = (event: StorageEvent) => {
        if (event.key === key || event.key === null) onChange()
      }
      window.addEventListener('storage', onStorage)
      return () => {
        local.delete(onChange)
        window.removeEventListener('storage', onStorage)
      }
    },
    [key],
  )

  // The raw string is the snapshot: a primitive, so React can compare it.
  const raw = useSyncExternalStore(
    subscribe,
    () => storage.get(key),
    () => null,
  )

  // `initial` and `parse` are treated like defaults: only the stored
  // string decides when the value changes.
  // oxlint-disable-next-line react-hooks/exhaustive-deps, react/memo-dependencies
  const value = useMemo(() => decode(raw, initial, parse), [raw])

  // an updater sees what is stored now, not what was rendered: two updates
  // in one go each build on the one before
  const defaults = useLatest({ initial, parse })
  const setValue = useCallback<SetStoredValue<T>>(
    (next) => {
      const { initial: fallback, parse: check } = defaults.current
      const resolved = isUpdater(next) ? next(decode(storage.get(key), fallback, check)) : next
      storage.set(key, JSON.stringify(resolved))
      notify(storage, key)
    },
    [key, defaults],
  )

  return [value, setValue] as const
}
