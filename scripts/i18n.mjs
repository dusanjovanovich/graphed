// pnpm i18n          writes every messages/sr-Cyrl.json from sr-Latn.json,
//                    and every Learn note's sr-Cyrl.mdx from sr-Latn.mdx
// pnpm i18n --check  also checks every catalog against English
//
// The message folders are the ones apps/web/project.inlang lists. Each has
// en.json, de.json and sr-Latn.json, written by people, and a generated
// sr-Cyrl.json (git-ignored). sr-Cyrl.overrides.json, when present, gives
// texts that transliteration can't (Latin variables, key names).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

import { transliterate, transliterateMdx } from './transliterate-sr.mjs'

const root = join(import.meta.dirname, '..')
const project = join(root, 'apps/web/project.inlang')
const settings = JSON.parse(readFileSync(join(project, 'settings.json'), 'utf8'))
const written = ['en', 'de', 'sr-Latn']
const dirs = settings['plugin.inlang.messageFormat'].pathPattern.map((pattern) =>
  dirname(resolve(project, '..', pattern)),
)

const read = (file) => {
  const { $schema: _, ...messages } = JSON.parse(readFileSync(file, 'utf8'))
  return messages
}

// every string a message can show: a plain text, or each variant's text
const texts = (value) =>
  typeof value === 'string' ? [value] : value.flatMap((v) => Object.values(v.match ?? {}))
const params = (value) =>
  [
    ...new Set(texts(value).flatMap((t) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))),
  ].toSorted((a, b) => a.localeCompare(b))

function cyrillic(value, override) {
  if (override !== undefined) return override
  if (typeof value === 'string') return transliterate(value)
  return value.map((v) => ({
    ...v,
    match: Object.fromEntries(Object.entries(v.match).map(([k, t]) => [k, transliterate(t)])),
  }))
}

const problems = []
const seen = new Map()
for (const dir of dirs) {
  const where = relative(root, dir)
  const catalogs = Object.fromEntries(
    written
      .filter((l) => existsSync(join(dir, `${l}.json`)))
      .map((l) => [l, read(join(dir, `${l}.json`))]),
  )
  for (const locale of written) if (!catalogs[locale]) problems.push(`${where}: no ${locale}.json`)
  const en = catalogs.en ?? {}
  for (const [key, value] of Object.entries(en)) {
    if (seen.has(key)) problems.push(`${key} is in both ${seen.get(key)} and ${where}`)
    seen.set(key, where)
    for (const locale of written.slice(1)) {
      const other = catalogs[locale]?.[key]
      if (other === undefined) problems.push(`${where}/${locale}.json: missing ${key}`)
      else if (params(other).join() !== params(value).join())
        problems.push(
          `${where}/${locale}.json: ${key} takes {${params(other).join()}}, English {${params(value).join()}}`,
        )
    }
  }
  for (const locale of written.slice(1)) {
    for (const key of Object.keys(catalogs[locale] ?? {}))
      if (!(key in en)) problems.push(`${where}/${locale}.json: ${key} is not in English`)
  }
  const overridesFile = join(dir, 'sr-Cyrl.overrides.json')
  const overrides = existsSync(overridesFile) ? JSON.parse(readFileSync(overridesFile, 'utf8')) : {}
  const latin = catalogs['sr-Latn'] ?? {}
  for (const [key, text] of Object.entries(overrides)) {
    if (!(key in latin)) problems.push(`${where}/sr-Cyrl.overrides.json: ${key} is not in sr-Latn`)
    else if (params(text).join() !== params(en[key] ?? '').join())
      problems.push(`${where}/sr-Cyrl.overrides.json: ${key} has other {params} than English`)
  }
  const out = { $schema: 'https://inlang.com/schema/inlang-message-format' }
  for (const [key, value] of Object.entries(latin)) out[key] = cyrillic(value, overrides[key])
  writeFileSync(join(dir, 'sr-Cyrl.json'), `${JSON.stringify(out, null, 2)}\n`)
}

// Learn notes: one folder per algorithm with en, de and sr-Latn, the same
// headings in each; sr-Cyrl.mdx is generated (git-ignored)
const notes = join(root, 'apps/web/src/features/note/notes')
const headings = (text) => [...text.matchAll(/^#{2,3} /gm)].length
for (const entry of existsSync(notes) ? readdirSync(notes, { withFileTypes: true }) : []) {
  if (!entry.isDirectory()) continue
  const dir = join(notes, entry.name)
  const where = relative(root, dir)
  const files = Object.fromEntries(
    written
      .filter((l) => existsSync(join(dir, `${l}.mdx`)))
      .map((l) => [l, readFileSync(join(dir, `${l}.mdx`), 'utf8')]),
  )
  for (const locale of written) if (!files[locale]) problems.push(`${where}: no ${locale}.mdx`)
  for (const locale of written.slice(1)) {
    if (files[locale] && files.en && headings(files[locale]) !== headings(files.en))
      problems.push(
        `${where}/${locale}.mdx: ${headings(files[locale])} headings, English ${headings(files.en)}`,
      )
  }
  if (files['sr-Latn']) writeFileSync(join(dir, 'sr-Cyrl.mdx'), transliterateMdx(files['sr-Latn']))
}

// every messages folder in the repo must be part of the project
const listed = new Set(dirs)
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.name === 'node_modules' || e.name === 'paraglide' || e.name.startsWith('.')
      ? []
      : e.isDirectory()
        ? e.name === 'messages'
          ? [join(dir, e.name)]
          : walk(join(dir, e.name))
        : [],
  )
for (const dir of [...walk(join(root, 'apps')), ...walk(join(root, 'packages'))]) {
  if (!listed.has(dir))
    problems.push(`${relative(root, dir)} is not in project.inlang/settings.json`)
}

if (process.argv.includes('--check') && problems.length > 0) {
  console.error(problems.join('\n'))
  process.exit(1)
}
