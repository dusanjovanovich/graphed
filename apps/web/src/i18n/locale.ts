import { safeLocalStorage, type SafeStorage } from '@graphed/hooks'
import { storageKey } from '@/lib/storage-key'
import {
  defineCustomClientStrategy,
  getLocale,
  isLocale,
  locales,
  setLocale as setParaglideLocale,
  type Locale,
} from '@/paraglide/runtime.js'

export { locales, type Locale }

// The language: what the user picked (kept in localStorage, a preference),
// else the browser's languages, else English. Not in the Redux store:
// Paraglide's message functions read it directly, and it must be known
// before the first render.

const LOCALE_KEY = storageKey('locale')

// Each language named in itself, so people can find their own.
export const localeNames: Record<Locale, string> = {
  en: 'English',
  de: 'Deutsch',
  'sr-Latn': 'Srpski (latinica)',
  'sr-Cyrl': 'Српски (ћирилица)',
}

// The best supported locale for a browser's language list. Serbian without
// a script means Latin, the default in everyday use online.
export function pickLocale(languages: readonly string[]): Locale | undefined {
  for (const tag of languages) {
    const lower = tag.toLowerCase()
    if (lower.startsWith('sr')) return lower.includes('cyrl') ? 'sr-Cyrl' : 'sr-Latn'
    const language = lower.split('-')[0]
    const match = locales.find((locale) => locale === language)
    if (match) return match
  }
  return undefined
}

const listeners = new Set<() => void>()
const notify = () => {
  for (const listener of listeners) listener()
}

// The current choice, read from storage once. Paraglide asks for the locale
// on every message call, so it must be cheap.
let current: Locale | undefined

function resolve(stored: string | null): Locale | undefined {
  if (isLocale(stored)) return stored
  return typeof navigator === 'undefined' ? undefined : pickLocale(navigator.languages)
}

// The latest request wins: a switch still waiting for its content is
// dropped when the user has picked another language meanwhile, here or in
// another tab.
let requests = 0

// Wires Paraglide to our storage. Call once, before the first render.
export function installLocale(storage: SafeStorage = safeLocalStorage) {
  current = resolve(storage.get(LOCALE_KEY))
  defineCustomClientStrategy('custom-graphed', {
    getLocale: () => current,
    setLocale: (locale) => {
      if (!isLocale(locale)) return
      current = locale
      storage.set(LOCALE_KEY, locale)
    },
  })
  applyToDocument(getLocale())
  // another tab chose a language: follow it
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key !== LOCALE_KEY) return
      requests++
      current = resolve(event.newValue)
      applyToDocument(getLocale())
      notify()
    })
  }
}

function applyToDocument(locale: Locale) {
  if (typeof document !== 'undefined') document.documentElement.lang = locale
}

// What the views on screen need in another language (a note), loaded
// before the switch: LocaleProvider remounts the app in the new language,
// and whatever isn't loaded yet would show its placeholder for a moment.
type Preparer = (locale: Locale) => Promise<unknown>
const preparers = new Set<Preparer>()
const PREPARE_AT_MOST_MS = 1500

export function addLocalePreparer(prepare: Preparer): () => void {
  preparers.add(prepare)
  return () => preparers.delete(prepare)
}

// Switches the language in place: no reload, so the graph and the session
// survive. What's on screen is loaded in the new language first (for at
// most 1.5s: offline, it switches anyway), then LocaleProvider re-renders
// the app with the new texts, in one step.
export async function changeLocale(locale: Locale) {
  const request = ++requests
  const prepared = Promise.all([...preparers].map((prepare) => prepare(locale).catch(() => {})))
  await Promise.race([prepared, new Promise((done) => setTimeout(done, PREPARE_AT_MOST_MS))])
  if (request !== requests) return
  await setParaglideLocale(locale, { reload: false })
  applyToDocument(locale)
  notify()
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export { getLocale }
