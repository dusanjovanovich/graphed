import { use, useDeferredValue, useSyncExternalStore } from 'react'

// Data loaded on demand and read during render with use(): the same key
// always gives the same promise (use() needs that to suspend only once),
// and a loader can start it early (preload). A failed load resolves to
// FAILED instead of throwing, so the view says so without an error
// boundary. A failure stays until something asks again on purpose (a
// retry, or a preload on the next visit): a read alone must get the same
// settled promise back, or use() would suspend on a new load every render.
export const FAILED = Symbol('failed')
type Loaded<T> = T | typeof FAILED

export interface Resource<T> {
  read(key: string): Promise<Loaded<T>>
  // called when the key's entry is replaced (a failure loaded again), so a
  // view that is still showing it reads the new one
  subscribe(key: string, onChange: () => void): () => void
  // starts the load, for a loader or a hover; the result is cached, and a
  // failure is loaded again
  preload(key: string): Promise<Loaded<T>>
  // loads a failure again (a "Try again" button); a value stays
  retry(key: string): Promise<Loaded<T>>
}

// React's use() reads `status` and `value` off a promise: one marked
// fulfilled is read at once, without suspending, so data that was
// preloaded renders in the same pass as the rest of the view.
type Tracked<T> = Promise<T> & { status?: 'pending' | 'fulfilled'; value?: T }

function settled<T>(promise: Promise<T>): Tracked<T> {
  const tracked: Tracked<T> = promise
  tracked.status = 'pending'
  void promise.then((value) => {
    tracked.status = 'fulfilled'
    tracked.value = value
  })
  return tracked
}

export function createResource<T>(load: (key: string) => Promise<T>): Resource<T> {
  const cache = new Map<string, Tracked<Loaded<T>>>()
  const listeners = new Map<string, Set<() => void>>()
  const subscribe = (key: string, onChange: () => void) => {
    const set = listeners.get(key) ?? new Set()
    listeners.set(key, set.add(onChange))
    return () => void set.delete(onChange)
  }
  const read = (key: string) => {
    let pending = cache.get(key)
    if (!pending) {
      pending = settled(load(key).catch(() => FAILED))
      cache.set(key, pending)
    }
    return pending
  }
  const again = (key: string) => {
    if (cache.get(key)?.value !== FAILED) return read(key)
    cache.delete(key)
    const next = read(key)
    for (const onChange of listeners.get(key) ?? []) onChange()
    return next
  }
  return { read, subscribe, preload: again, retry: again }
}

// Reads a resource's entry during render (suspending on a cold load) and
// follows it when it is replaced: a failure that a retry, a loader or a
// hover loads again shows up in a view that is still open. While the new
// load runs, the view keeps showing what it had (useDeferredValue), so a
// "Try again" button stays put, with focus, instead of a placeholder.
export function useResource<T>(resource: Resource<T>, key: string): Loaded<T> {
  const current = useSyncExternalStore(
    (onChange) => resource.subscribe(key, onChange),
    () => resource.read(key),
  )
  return use(useDeferredValue(current))
}
