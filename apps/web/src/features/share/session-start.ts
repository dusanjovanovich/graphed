import type { SafeStorage } from '@graphed/hooks'
import { SESSION_KEY, tabStorage } from '@/lib/tab-storage'

import { loadSession } from './load'
import type { Restored } from './session'
import { isShareHash } from './share-hash'

// The part of a tab's session that is there from the start: where it is
// kept, and reading it before the app's first screen. The rest (what to
// save, how to read it back) loads when there is a session to read, and
// when the page is idle.

let pending: Restored[] | null = null
let asked = false

// The shell's loader: reads the saved session once, before the shell
// renders, so the structures are there in its first frame. A share link in
// the address wins, and a session that can't be read is left alone.
export async function readSession(storage: SafeStorage = tabStorage): Promise<null> {
  if (asked) return null
  asked = true
  const text = storage.get(SESSION_KEY)
  if (!text || isShareHash(location.hash.slice(1))) return null
  try {
    pending = await (await loadSession()).openSession(text)
  } catch {
    // its code couldn't be loaded (offline before it was cached): the app
    // starts as it would without a session
  }
  return null
}

// what readSession found, handed over once
export function takeSession(): Restored[] {
  const taken = pending ?? []
  pending = null
  return taken
}

export const keepSession = (text: string, storage: SafeStorage = tabStorage) =>
  storage.set(SESSION_KEY, text)

// for tests: the next readSession reads again
export function forgetSessionRead() {
  asked = false
  pending = null
}
