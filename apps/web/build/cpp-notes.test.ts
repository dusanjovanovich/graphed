import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { registry } from '@graphed/engine'
import { implementations, parseSections } from '@graphed/engine/implementations'

import { shownLines } from '../src/features/learn/cpp-lines.ts'

// Each structure's C++ page is a note (notes/cpp-<kind>/<locale>.mdx):
// every piece of code it shows must be in the headers, and every algorithm
// of the structure must have its anchor on it, in every language.

const notes = join(import.meta.dirname, '../src/features/note/notes')
const headers = join(import.meta.dirname, '../../../packages/engine/src/implementations')
const LOCALES = ['en', 'de', 'sr-Latn']
const kinds = Object.keys(implementations)
const pages = kinds.flatMap((kind) => LOCALES.map((locale) => ({ kind, locale })))

const attributes = (tag: string) =>
  Object.fromEntries([...tag.matchAll(/(\w+)="([^"]*)"/g)].map(([, key, value]) => [key, value]))
const tags = (source: string, name: string) =>
  [...source.matchAll(new RegExp(`<${name}\\b([^>]*)/>`, 'g'))].map(([, inner]) =>
    attributes(inner ?? ''),
  )
const path = (kind: string, locale: string) => join(notes, `cpp-${kind}`, `${locale}.mdx`)
const note = (kind: string, locale: string) => readFileSync(path(kind, locale), 'utf8')

const byText = (a = '', b = '') => a.localeCompare(b)

// the code a <Code> names, or why it can't be shown
function check(kind: string, { file = '', section = '', lines }: Record<string, string>) {
  const header = implementations[kind]?.files.find((f) => f.name === file)
  if (!header) return 'no such file'
  const parts = parseSections(readFileSync(join(headers, kind, header.path), 'utf8'))
  const found = parts.filter((part) => part.name === section)
  const [part] = found
  if (found.length !== 1 || !part) return `${found.length} sections named so`
  const runs = part.lines.map((line) => [[0, line] as const])
  return shownLines({ ...part, lines: runs }, lines) ? 'ok' : 'lines outside the section'
}

// The functions "Your turn" asks for, by structure: each must be named in
// that part of every note and be a stub in the structure's starter.
const EXERCISES: Record<string, readonly string[]> = {
  graph: ['dfs', 'topologicalSort', 'deleteNode'],
  tree: ['deleteByCopyingSuccessor', 'remove', 'removeFixup'],
  heap: ['heapify', 'heapSort'],
  btree: ['borrowFromLeft', 'borrowFromRight', 'merge', 'deleteFrom', 'fixChild'],
  trie: ['wordsWithPrefix', 'remove'],
  huffman: ['huffmanEncode', 'huffmanDecode'],
  'union-find': ['Union'],
  'segment-tree': ['update'],
}

// "Your turn": from its starter button to the last heading
const yourTurn = (source: string) =>
  source.slice(source.lastIndexOf('<CopyStarter />'), source.lastIndexOf('\n## '))

// every definition of a function in a header: its body, with the comment
// lines just above it (where a stub's TODO may be)
function bodiesOf(source: string, name: string) {
  const opening = new RegExp(
    String.raw`(?:^[ \t]*//.*\n)*^.*\b${name}\s*\([^;{]*\)\s*(?:const\s*)?\{`,
    'gm',
  )
  return [...source.matchAll(opening)].map((match) => {
    let depth = 0
    for (let i = match.index + match[0].length - 1; i < source.length; i++) {
      depth += source[i] === '{' ? 1 : source[i] === '}' ? -1 : 0
      if (depth === 0) return source.slice(match.index, i + 1)
    }
    return source.slice(match.index)
  })
}

const startersOf = (kind: string) =>
  (implementations[kind]?.starters ?? []).map((file) =>
    readFileSync(join(headers, kind, 'starters', file), 'utf8'),
  )

// the note's outline: its headings' levels and its components, in order
const outline = (source: string) =>
  [...source.matchAll(/^(?:(#{2,3}) |<(\w+)([^>]*)\/>)/gm)].map(
    ([, level, name, rest]) => level ?? `<${name}${rest}/>`,
  )

describe('the C++ pages’ notes', () => {
  it.each(pages)('$kind in $locale is there', ({ kind, locale }) => {
    expect(existsSync(path(kind, locale))).toBe(true)
  })

  it.each(pages)('$kind in $locale shows only code its headers have', ({ kind, locale }) => {
    const codes = tags(note(kind, locale), 'Code')
    expect(codes.length).toBeGreaterThan(0)
    for (const code of codes)
      expect({ ...code, is: check(kind, code) }).toEqual({ ...code, is: 'ok' })
  })

  it.each(pages)('$kind in $locale has an anchor for each algorithm', ({ kind, locale }) => {
    const ids = registry.algorithmsFor(kind).map((a) => a.id)
    const source = note(kind, locale)
    const anchors = tags(source, 'AlgorithmHeading').map(({ id }) => id)
    expect(anchors.toSorted(byText)).toEqual(ids.toSorted(byText))
    // and each Run link opens one of them
    const runs = tags(source, 'RunLink').map(({ id }) => id)
    expect(runs.filter((id) => !ids.includes(id ?? ''))).toEqual([])
  })

  it.each(pages)(
    '$kind in $locale asks for the functions its starter leaves out',
    ({ kind, locale }) => {
      const exercises = yourTurn(note(kind, locale))
      expect((EXERCISES[kind] ?? []).filter((name) => !exercises.includes(`\`${name}`))).toEqual([])
    },
  )

  // and every "Write `name`" is one of them
  it.each(kinds)('%s asks in English only for the functions listed here', (kind) => {
    const asked = yourTurn(note(kind, 'en')).matchAll(/(?:Write|Finish)(?: the [\w-]+)? `(\w+)/g)
    const names = EXERCISES[kind] ?? []
    expect(
      [...asked].map(([, name]) => name).filter((name) => !names.includes(name ?? '')),
    ).toEqual([])
  })

  it.each(kinds)('%s: every exercise is a stub in the starter', (kind) => {
    const starters = startersOf(kind)
    const stubs = EXERCISES[kind] ?? []
    const missing = stubs.filter(
      (name) =>
        !starters.some((source) => bodiesOf(source, name).some((body) => body.includes('// TODO'))),
    )
    expect(missing).toEqual([])
  })

  it.each(pages.filter(({ locale }) => locale !== 'en'))(
    '$kind in $locale has the same headings and pieces as in English',
    ({ kind, locale }) => {
      expect(outline(note(kind, locale))).toEqual(outline(note(kind, 'en')))
    },
  )
})
