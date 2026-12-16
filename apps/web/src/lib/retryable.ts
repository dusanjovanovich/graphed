// A load that runs once per key and shares its promise, but forgets a
// failure: the next call tries again (offline before the app was cached,
// or old files gone after a deploy). Without a key it is one load.
export function retryable<T, K = void>(load: (key: K) => Promise<T>): (key: K) => Promise<T> {
  const pending = new Map<K, Promise<T>>()
  return (key) => {
    let promise = pending.get(key)
    if (!promise) {
      promise = load(key).catch((error: unknown) => {
        pending.delete(key)
        throw error
      })
      pending.set(key, promise)
    }
    return promise
  }
}
