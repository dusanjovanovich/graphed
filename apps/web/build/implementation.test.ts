import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { implementations, joinSections } from '@graphed/engine/implementations'

import { TOKEN_KINDS } from '../src/features/code/token-kinds.ts'
import { highlightPlugin } from './highlight-plugin.ts'
import { highlightImplementation, starterTexts } from './implementation.ts'

const manifestOf = (kind: string) =>
  fileURLToPath(import.meta.resolve(`@graphed/engine/implementations/${kind}/index.ts`))

describe('a structure’s C++ implementation', () => {
  it.each(Object.keys(implementations))(
    '%s: every file comes back whole from its highlighted sections',
    async (kind) => {
      const manifest = manifestOf(kind)
      const data = await highlightImplementation(manifest)
      expect(data.files.map((f) => f.name)).toEqual(implementations[kind]?.files.map((f) => f.name))
      expect(data.starters).toEqual(implementations[kind]?.starters)
      // the starter's text comes on its own, each header whole
      const starter = await starterTexts(manifest)
      expect(starter.map((s) => s.name)).toEqual(implementations[kind]?.starters)
      for (const { name, text } of starter)
        expect(text).toBe(readFileSync(join(dirname(manifest), 'starters', name), 'utf8'))
      for (const file of data.files) {
        const sections = file.sections.map((section) => ({
          ...section,
          lines: section.lines.map((runs) => runs.map(([, text]) => text).join('')),
        }))
        const { path } = implementations[kind]?.files.find((f) => f.name === file.name) ?? {}
        const source = readFileSync(join(dirname(manifest), path ?? ''), 'utf8')
        expect(joinSections(sections, file.finalNewline)).toBe(source)
        // no marker is shown
        expect(sections.flatMap((s) => s.lines).some((line) => line.includes('@section'))).toBe(
          false,
        )
      }
    },
    30_000,
  )

  it('colours the code', async () => {
    const data = await highlightImplementation(manifestOf('trie'))
    const kinds = new Set(
      data.files.flatMap((f) =>
        f.sections.flatMap((s) =>
          s.lines.flatMap((runs) => runs.map(([kind]) => TOKEN_KINDS[kind])),
        ),
      ),
    )
    expect([...kinds]).toEqual(expect.arrayContaining(['keyword', 'type', 'comment']))
  })

  it('is a `?cpp` import of the manifest', async () => {
    const plugin = highlightPlugin()
    const load = plugin.load as (this: unknown, id: string) => Promise<{ code: string } | null>
    const result = await load.call({ addWatchFile: () => {} }, `${manifestOf('trie')}?cpp`)
    expect(result?.code).toMatch(/^export default \{"files":\[\{"name":"trie.h","role":"structure"/)
  })
})
