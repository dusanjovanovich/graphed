import {
  useEffect,
  useLayoutEffect,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from 'react'

import { useRafBatch } from './use-raf-batch'

// What components want back after they are mounted again (a language switch
// remounts the app), held in memory for the session. Never written to
// storage.
const kept = new Map<string, unknown>()

// Forgets everything remembered, as a page load would. For tests, which
// otherwise carry one test's state into the next.
export function forgetKept(): void {
  kept.clear()
}

// What was remembered under `key`, or `fallback`. The one place the stored
// type is trusted: each key is written only by the hook call that reads it.
function read<T>(key: string, fallback: T): T {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a key is only written with the type it is read with
  return kept.has(key) ? (kept.get(key) as T) : fallback
}

// Like useState, but the value is also remembered under `key` for as long as
// the page lives, so a component that is unmounted and mounted again starts
// from what it had. Keys must be unique to what they describe. Another key
// is another value: it is read, or starts from `initial`.
export function useKeptState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState(() => read(key, initial))
  const [shownKey, setShownKey] = useState(key)
  if (shownKey !== key) {
    setShownKey(key)
    setValue(read(key, initial))
  }
  useEffect(() => {
    if (shownKey === key) kept.set(key, value)
  }, [key, shownKey, value])
  return [value, setValue]
}

// Remembers how far an element is scrolled under `key` (saved as it scrolls,
// at most once per frame) and puts it back when the element is mounted again.
// The position is kept as a share of what can scroll, so it holds when the
// content is taller or shorter than before (text in another language).
export function useKeptScroll(key: string, ref: RefObject<HTMLElement | null>): void {
  const save = useRafBatch(() => {
    const element = ref.current
    const range = element ? element.scrollHeight - element.clientHeight : 0
    if (element && range > 0) kept.set(scrollKey(key), element.scrollTop / range)
  })

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const share = kept.get(scrollKey(key))
    if (typeof share === 'number')
      element.scrollTop = share * (element.scrollHeight - element.clientHeight)
    element.addEventListener('scroll', save, { passive: true })
    return () => element.removeEventListener('scroll', save)
  }, [key, ref, save])
}

const scrollKey = (key: string) => `scroll:${key}`
