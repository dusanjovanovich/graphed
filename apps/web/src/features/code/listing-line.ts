import type { CodeListingLine, CodeTokenKind } from '@graphed/ui'

import { TOKEN_KINDS } from './token-kinds'

// the build's kinds are the listing's (a kind it adds fails to compile here)
const KINDS: readonly CodeTokenKind[] = TOKEN_KINDS

// A line highlighted by the build (runs of [kind number, text]) as a code
// listing takes it; its runs join to its text.
export function listingLine(
  runs: readonly (readonly [kind: number, text: string])[],
  id: string,
): CodeListingLine {
  const tokens = runs.map(([kind, text]) => ({ kind: KINDS[kind] ?? 'plain', text }))
  return { id, text: tokens.map((token) => token.text).join(''), tokens }
}
