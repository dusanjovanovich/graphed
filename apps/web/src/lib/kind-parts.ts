import { retryable } from './retryable'

// Parts per structure: some come with their view (given as they are), the
// rest load the first time their view shows (given as a load). `load` is
// for the route's loader, which waits; a failed load is forgotten, so the
// next navigation tries again. `get` reads them during render, once
// loaded. `what` names the parts in the error a read too early throws.
export function kindParts<K extends string, T>(
  sources: Record<K, T | (() => Promise<T>)>,
  what: string,
): { load: (kind: K) => Promise<void>; get: (kind: K) => T } {
  // parts are never functions themselves: a function is a load
  const isLoad = (source: T | (() => Promise<T>)): source is () => Promise<T> =>
    typeof source === 'function'
  const isParts = (source: T | (() => Promise<T>)): source is T => !isLoad(source)
  const loaded = new Map<K, T>()
  const load = retryable(async (kind: K) => {
    const source = sources[kind]
    if (isLoad(source)) loaded.set(kind, await source())
  })
  const get = (kind: K): T => {
    const source = sources[kind]
    const parts = isParts(source) ? source : loaded.get(kind)
    if (parts === undefined) throw new Error(`The ${kind} ${what} haven't loaded`)
    return parts
  }
  return { load, get }
}
