import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { parseListing } from '@graphed/engine/listing'

import { TOKEN_KINDS, type HighlightedLine } from '../src/features/code/token-kinds.ts'
import { highlightListing, type Language } from './highlight.ts'
import { highlightPlugin } from './highlight-plugin.ts'

// every token of a listing as `kind text`, blanks left out
const kinds = (lines: readonly HighlightedLine[]) =>
  lines.flatMap((line) =>
    line.tokens.flatMap(([kind, text]) =>
      text.trim() ? [`${TOKEN_KINDS[kind]} ${text.trim()}`] : [],
    ),
  )

describe('highlighting a listing', () => {
  it('reads TypeScript', async () => {
    const lines = await highlightListing(
      [
        '// What this does.',
        'export function visit(graph: Graph, start: string): string[] {',
        '  const seen = new Set([start]) // @line init',
        '  for (const v of graph.get(start) ?? []) seen.add(`${v}!`)',
        '  return [...seen].slice(0, 2)',
        '}',
      ].join('\n'),
      'typescript',
    )
    expect(kinds(lines)).toEqual(
      expect.arrayContaining([
        // a keyword's space joins it, and so does the next keyword
        'keyword export function',
        'function visit',
        'type Graph',
        'type string',
        'keyword const',
        'keyword new',
        // the grammar reads a constructor call as a call
        'function Set',
        'keyword of',
        'function get',
        'operator ??',
        'string `',
        'plain v',
        'number 0',
        'punctuation ${',
        'punctuation }',
      ]),
    )
    // the header is gone, and so is the marker
    expect(lines[0]?.tokens.map(([, text]) => text).join('')).toMatch(/^export function/)
    expect(lines[1]?.ids).toEqual(['init'])
    expect(kinds(lines).some((token) => token.includes('@line'))).toBe(false)
  })

  it('reads Python', async () => {
    const lines = await highlightListing(
      [
        '# What this does.',
        '@dataclass',
        'class Node:',
        '    keys: list[int]',
        '',
        'def first(node: Node) -> int | None:',
        '    # the leftmost key  @line pick',
        '    return node.keys[0] if node.keys and len(node.keys) > 1 else None',
      ].join('\n'),
      'python',
    )
    expect(kinds(lines)).toEqual(
      expect.arrayContaining([
        'preprocessor @dataclass',
        'keyword class',
        'type Node',
        'keyword def',
        'function first',
        'comment # the leftmost key',
        'keyword return',
        'number 0',
        'keyword and',
        'function len',
        'operator >',
        'operator |',
        'keyword None',
        'keyword else None',
      ]),
    )
    expect(lines.find((line) => line.ids.length)?.ids).toEqual(['pick'])
  })

  it('reads C++', async () => {
    const lines = await highlightListing(
      [
        '// What this does.',
        '#include <vector>',
        '',
        'std::size_t count(const std::vector<int>& xs) {',
        '  int n = 0; // @line init',
        '  for (int x : xs) n += x > 1 ? 1 : 0;',
        '  return n;',
        '}',
      ].join('\n'),
      'cpp',
    )
    expect(kinds(lines)).toEqual(
      expect.arrayContaining([
        'preprocessor #include',
        'string <vector>',
        'type std',
        'type size_t',
        'function count',
        'keyword const',
        'type int',
        'operator &',
        'keyword for',
        'operator +=',
        'number 1',
        'keyword return',
      ]),
    )
    expect(lines[0]?.tokens.map(([, text]) => text).join('')).toBe('#include <vector>')
  })
})

// every listing the app shows, from the engine's code folders
const algorithms = join(import.meta.dirname, '../../../packages/engine/src/algorithms')
const languageOf = (file: string): Language =>
  file.endsWith('.py') ? 'python' : file.endsWith('.cpp') ? 'cpp' : 'typescript'
const listings = readdirSync(algorithms, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap(({ name: kind }) =>
    readdirSync(join(algorithms, kind, 'code'))
      .filter((file) => /\.(ts|py|cpp)$/.test(file) && !/\.test\.ts$|^run\./.test(file))
      .map((file) => join(algorithms, kind, 'code', file)),
  )

describe('every listing', () => {
  it('is found', () => expect(listings.length).toBeGreaterThanOrEqual(102))

  it.each(listings.map((file) => [file.slice(algorithms.length + 1), file]))(
    '%s keeps the lines, text and ids parseListing gives',
    async (_, file) => {
      const source = readFileSync(file, 'utf8')
      const lines = await highlightListing(source, languageOf(file))
      const shown = lines.map((line) => ({
        text: line.tokens.map(([, text]) => text).join(''),
        ids: line.ids,
      }))
      expect(shown).toEqual(parseListing(source))
    },
  )
})

describe('the plugin', () => {
  const plugin = highlightPlugin()
  const load = plugin.load as (this: unknown, id: string) => Promise<{ code: string } | null>
  const context = { addWatchFile: () => {} }
  const [first = ''] = listings

  it('turns a `?highlight` import into the listing as data', async () => {
    const result = await load.call(context, `${first}?highlight`)
    expect(result?.code).toMatch(/^export default \[\{"ids":/)
  })

  it('leaves other imports alone and refuses a file it has no grammar for', async () => {
    expect(await load.call(context, first)).toBeNull()
    await expect(load.call(context, '/x/notes.md?highlight')).rejects.toThrow(/no grammar/)
  })
})
