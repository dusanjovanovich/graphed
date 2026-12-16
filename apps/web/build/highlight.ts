// Syntax highlighting for the code listings, done while building: Shiki
// tokenizes each listing with the TextMate grammars, and the app gets the
// lines already split into kinds of token (no highlighter in the browser).
import { createHighlighter, type ThemeRegistration } from 'shiki'

// the parser alone: it has no imports, so the build's Node loads it as is
import { parseListing } from '@graphed/engine/listing'

import {
  TOKEN_KINDS,
  type HighlightedLine,
  type TokenKind,
} from '../src/features/code/token-kinds.ts'

export type Language = 'typescript' | 'python' | 'cpp'

// Which TextMate scopes make which kind. The grammar's most specific match
// wins, as in any editor theme: `keyword.operator.new` is a keyword though
// `keyword.operator` is an operator. Anything unmatched is plain.
const SCOPES: Record<Exclude<TokenKind, 'plain'>, readonly string[]> = {
  keyword: [
    'keyword',
    'storage.type',
    'storage.modifier',
    'constant.language',
    'variable.language',
    'keyword.operator.new',
    // of, in, typeof, keyof
    'keyword.operator.expression',
    // and, or, not, is
    'keyword.operator.logical.python',
  ],
  type: [
    'entity.name.type',
    'entity.name.class',
    'entity.other.inherited-class',
    'support.type',
    'support.class',
    // int, double, bool, size_t
    'storage.type.built-in',
    // std::
    'entity.name.scope-resolution',
  ],
  function: ['entity.name.function', 'support.function', 'meta.function-call.generic'],
  string: ['string', 'punctuation.definition.string'],
  number: ['constant.numeric'],
  comment: ['comment', 'punctuation.definition.comment'],
  preprocessor: [
    'keyword.control.directive',
    'punctuation.definition.directive',
    'entity.name.function.decorator',
    'punctuation.definition.decorator',
  ],
  operator: [
    'keyword.operator',
    'storage.modifier.pointer',
    'storage.modifier.reference',
    'storage.type.function.arrow',
  ],
  punctuation: ['punctuation', 'meta.brace', 'keyword.operator.type.annotation'],
}

// The code inside a template string's ${…} is code again, not string
const PLAIN = ['meta.template.expression', 'meta.embedded']

// A theme whose colours are the kinds' numbers: Shiki resolves the scopes
// as for any theme, and each token's colour says its kind.
const colour = (kind: TokenKind) => `#${TOKEN_KINDS.indexOf(kind).toString(16).padStart(6, '0')}`
const THEME = 'graphed-kinds'
const scoped = TOKEN_KINDS.filter((kind) => kind !== 'plain')
const theme: ThemeRegistration = {
  name: THEME,
  type: 'dark',
  fg: colour('plain'),
  bg: '#ffffff',
  settings: [
    { settings: { foreground: colour('plain') } },
    { scope: PLAIN, settings: { foreground: colour('plain') } },
    ...scoped.map((kind) => ({ scope: [...SCOPES[kind]], settings: { foreground: colour(kind) } })),
  ],
}

let highlighter: ReturnType<typeof createHighlighter> | undefined
const load = () =>
  (highlighter ??= createHighlighter({
    themes: [theme],
    langs: ['typescript', 'python', 'cpp'],
  }))

// A listing's lines (parseListing: markers out, header dropped), each with
// its ids and its text as runs of one kind. The shown text is what gets
// tokenized: markers are trailing comments and the header is whole lines
// of comment, so leaving them out changes nothing before them.
export async function highlightListing(
  source: string,
  language: Language,
): Promise<HighlightedLine[]> {
  const lines = parseListing(source)
  const runs = await tokenizeLines(
    lines.map((line) => line.text),
    language,
  )
  return lines.map((line, i) => ({ ids: line.ids, tokens: runs[i] ?? [] }))
}

// Each line as runs of one kind of token. The lines are tokenized
// together: a line's tokens depend on the ones before it (an open comment).
export async function tokenizeLines(
  lines: readonly string[],
  language: Language,
): Promise<[kind: number, text: string][][]> {
  // no time limit on a line: the default (half a second) gives up on a busy
  // machine and leaves the rest of the line as one run, silently
  const tokens = (await load()).codeToTokensBase(lines.join('\n'), {
    lang: language,
    theme,
    tokenizeTimeLimit: 0,
  })
  if (tokens.length !== lines.length) throw new Error('highlight: the lines moved')
  return lines.map((line, i) => {
    const runs = merge(
      (tokens[i] ?? []).map((token) => [kindOf(token.color), token.content] as const),
    )
    if (runs.map(([, text]) => text).join('') !== line)
      throw new Error(`highlight: line ${i + 1} lost text`)
    return runs
  })
}

function kindOf(color: string | undefined): number {
  const kind = Number.parseInt((color ?? '').slice(1, 7), 16)
  return Number.isInteger(kind) && kind < TOKEN_KINDS.length ? kind : 0
}

// Whitespace takes the kind of the token before it (or, at the start of
// a line, the one after), and neighbours of one kind become one run:
// fewer, longer runs to ship.
function merge(runs: readonly (readonly [number, string])[]): [number, string][] {
  const out: [number, string][] = []
  runs.forEach(([kind, text], i) => {
    const last = out.at(-1)
    const as = text.trim() !== '' ? kind : last ? last[0] : (runs.at(i + 1)?.[0] ?? kind)
    if (last?.[0] === as) last[1] += text
    else out.push([as, text])
  })
  return out
}
