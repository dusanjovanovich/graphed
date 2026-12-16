// The kinds of token a highlighted listing is made of, in the order the
// build numbers them (build/highlight.ts): a listing module stores each
// token's kind as its index here, which keeps the listings' chunk small.
// No imports, so the build can read it too.
export const TOKEN_KINDS = [
  'plain',
  'keyword',
  'type',
  'function',
  'string',
  'number',
  'comment',
  'preprocessor',
  'operator',
  'punctuation',
] as const

export type TokenKind = (typeof TOKEN_KINDS)[number]

// A listing line as the build emits it: the pseudocode lines it
// implements, and its text as [kind index, text] runs
export interface HighlightedLine {
  ids: readonly string[]
  tokens: readonly (readonly [kind: number, text: string])[]
}
