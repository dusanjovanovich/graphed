import { m } from '@/paraglide/messages.js'
import { getLocale } from '@/paraglide/runtime.js'

// A list in the current language's style ("A, B und C", "A, B i C"), or "None" for an empty list.
export function listOrNone(items: readonly string[]): string {
  if (items.length === 0) return m.inspector_neighboursNone()
  return new Intl.ListFormat(getLocale(), { style: 'short', type: 'unit' }).format(items)
}
