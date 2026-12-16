import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { transliterate, transliterateMdx } from '../../../scripts/transliterate-sr.mjs'
import { frameMessages } from './first-frame'
import { assertMessageModules, isMessageModules } from './i18n'
import { isSource } from './i18n-plugin'

const root = join(import.meta.dirname, '../../..')

describe('Serbian transliteration', () => {
  it('maps letters and the lj, nj and dž digraphs', () => {
    expect(transliterate('Ljubav, njiva, džep, Đorđe, šuma, čaša, ćup, žaba')).toBe(
      'Љубав, њива, џеп, Ђорђе, шума, чаша, ћуп, жаба',
    )
    expect(transliterate('LJUBAV, DŽEP')).toBe('ЉУБАВ, ЏЕП')
  })

  it('transliterates single capitals and keeps true two-letter n+j, d+ž', () => {
    expect(transliterate('U redu. I dalje radi.')).toBe('У реду. И даље ради.')
    expect(transliterate('konjunkcija, Injekcija, nadživeti')).toBe(
      'конјункција, Инјекција, надживети',
    )
  })

  it('keeps the name and file formats in Latin', () => {
    expect(transliterate('Preuzmi Graphed JSON ili SVG')).toBe('Преузми Graphed JSON или SVG')
    expect(transliterate('TypeScript, Python i C++')).toBe('TypeScript, Python и C++')
  })

  it('transliterates only the prose of a note', () => {
    const note = [
      'Ako je `dist[u] + w` manje, **zabeleži** [ovo](https://x.org/a).',
      '<TryIt preset="weighted" />',
      '```py',
      'dist = {}',
      '```',
    ].join('\n')
    expect(transliterateMdx(note)).toBe(
      [
        'Ако је `dist[u] + w` мање, **забележи** [ово](https://x.org/a).',
        '<TryIt preset="weighted" />',
        '```py',
        'dist = {}',
        '```',
      ].join('\n'),
    )
  })

  it('keeps placeholders, acronyms and key names as written', () => {
    expect(transliterate('Idi dublje: DFS({node}) i pritisni E ili F2')).toBe(
      'Иди дубље: DFS({node}) и притисни E или F2',
    )
  })
})

describe('message catalogs', () => {
  it('are complete in every language and listed in the project', () => {
    // exits non-zero and prints every problem otherwise
    expect(() =>
      execFileSync(process.execPath, [join(root, 'scripts/i18n.mjs'), '--check'], {
        stdio: 'pipe',
      }),
    ).not.toThrow()
  })

  it('use every app message somewhere in the code', () => {
    const { $schema: _, ...messages } = JSON.parse(
      readFileSync(join(import.meta.dirname, '../messages/en.json'), 'utf8'),
    ) as Record<string, unknown>
    const code = execFileSync(
      'git',
      ['grep', '--untracked', '-h', '-o', 'm\\.[A-Za-z0-9_]*', '--', 'src'],
      {
        cwd: join(import.meta.dirname, '..'),
        encoding: 'utf8',
      },
    )
    // the first frame reads some messages at build time
    const used = new Set([...code.split('\n').map((line) => line.slice(2)), ...frameMessages])
    expect(Object.keys(messages).filter((key) => !used.has(key))).toEqual([])
  })

  it('keep the compiled messages tree-shakeable', async () => {
    // without a module per message and Paraglide's "sideEffects": false,
    // every message in every language ships with the initial JS
    await expect(
      assertMessageModules(join(import.meta.dirname, '../src/paraglide')),
    ).resolves.toBeUndefined()
  })

  it("are told apart from the dev server's module per language", () => {
    const perMessage = [
      "/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */",
      "export * from './inspector_title.js'",
    ].join('\n')
    const perLocale = [
      'import { getLocale } from "../runtime.js"',
      'import * as __en from "./en.js"',
      'export const inspector_title = () => __en.inspector_title()',
    ].join('\n')
    expect(isMessageModules(perMessage)).toBe(true)
    expect(isMessageModules(perLocale)).toBe(false)
  })
})

describe('what recompiles the messages in dev', () => {
  it('is a catalog or the Cyrillic overrides, never a generated file', () => {
    expect(isSource('/app/messages/de.json')).toBe(true)
    expect(isSource('/engine/src/core/messages/en.json')).toBe(true)
    expect(isSource('/app/messages/sr-Cyrl.overrides.json')).toBe(true)
    expect(isSource('/app/messages/sr-Cyrl.json')).toBe(false)
    expect(isSource('/app/src/notes/en.mdx')).toBe(false)
  })
})
