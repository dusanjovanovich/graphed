// Structural rules that lint can't express on its own. The import rules
// themselves live in .oxlintrc.json (no-restricted-imports per layer).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const features = join(import.meta.dirname, '../src/features')

describe('architecture', () => {
  it('gives every feature a public index', () => {
    const missing = readdirSync(features, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .filter((name) => !existsSync(join(features, name, 'index.ts')))
    expect(missing).toEqual([])
  })

  it('loads algorithm texts only with the Run, Learn and palette chunks', () => {
    // the route modules (lazy) and the test setup may register them; any
    // other importer would pull every algorithm's texts into the initial JS
    const allowed = new Set([
      'features/run/index.ts',
      'features/learn/index.ts',
      // Learn's C++ page, a lazy route module of its own
      'features/learn/cpp-route.ts',
      // the command palette lists every algorithm; it loads on first open
      'features/palette/index.ts',
      'test/setup.ts',
    ])
    const src = join(import.meta.dirname, '../src')
    const importers = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.tsx?$/.test(file) && !file.startsWith('paraglide'))
      .filter((file) =>
        /i18n\/algorithm-texts|catalogs\/algorithms/.test(readFileSync(join(src, file), 'utf8')),
      )
      .filter((file) => !file.startsWith('i18n/'))
    expect(importers.toSorted()).toEqual([...allowed].toSorted())
  })
})
