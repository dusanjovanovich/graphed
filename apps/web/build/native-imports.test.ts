import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

// Vite loads its config, and the build files it imports, with Node's own
// loader as well (`configLoader: 'native'`), which resolves a relative
// import only by its full file name. Every file the config reaches, the
// app's own sources among them, writes its relative imports with their
// extension.
const here = import.meta.dirname
const relative = /(?:import|export)[^'"]*?from\s+['"](\.{1,2}\/[^'"]+)['"]/g

function reached(): Map<string, string[]> {
  const entries = [
    resolve(here, '../vite.config.ts'),
    ...readdirSync(here)
      .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
      .map((file) => join(here, file)),
  ]
  const missing = new Map<string, string[]>()
  const seen = new Set<string>()
  const queue = [...entries]
  while (queue.length > 0) {
    const file = queue.pop()!
    if (seen.has(file)) continue
    seen.add(file)
    // comments left out: they may show an import as an example
    const source = readFileSync(file, 'utf8').replaceAll(/^\s*\/\/.*$/gm, '')
    for (const [, specifier = ''] of source.matchAll(relative)) {
      if (!/\.(ts|tsx|js|mjs|json)$/.test(specifier)) {
        missing.set(file, [...(missing.get(file) ?? []), specifier])
        continue
      }
      if (/\.tsx?$/.test(specifier)) queue.push(resolve(dirname(file), specifier))
    }
  }
  return missing
}

describe("the files Vite's config reaches", () => {
  it('name every relative import with its extension', () => {
    expect(Object.fromEntries(reached())).toEqual({})
  })
})
