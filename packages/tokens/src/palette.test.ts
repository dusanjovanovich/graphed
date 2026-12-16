import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { palette } from './palette'
import { semanticTokens, themeColors } from './tokens'

// PALETTE.md and palette/*.svg are file snapshots of the generator:
// `pnpm --filter @graphed/tokens palette` (vitest -u) rewrites them, and a
// plain run fails while they are stale.
const root = join(import.meta.dirname, '..')
const files = palette((file) => readFileSync(join(root, 'src', file), 'utf8'))

describe('the generated palette', () => {
  it.each([...files])('%s is up to date', async (path, content) => {
    await expect(content).toMatchFileSnapshot(join(root, path))
  })

  it('has no swatch for a token that is gone (delete it)', () => {
    const written = readdirSync(join(root, 'palette')).map((file) => `palette/${file}`)
    expect(written.filter((path) => !files.has(path))).toEqual([])
  })

  it('shows every semantic token with a swatch and both themes', () => {
    const doc = files.get('PALETTE.md') ?? ''
    for (const token of semanticTokens) {
      expect(doc).toContain(`![${token}](palette/${token}.svg)`)
    }
  })

  it("gives the browser chrome the top bar's colour in each theme", () => {
    const row = (files.get('PALETTE.md') ?? '')
      .split('\n')
      .find((line) => line.includes('| `topbar` |'))
    expect(row).toContain(`\`${themeColors.dark}\``)
    expect(row).toContain(`\`${themeColors.light}\``)
  })

  it('resolves state layers to translucent colours', () => {
    const doc = files.get('PALETTE.md') ?? ''
    // hover: the text colour at 7% in dark
    expect(doc).toMatch(/`hover` \| [^|]+ \| `ink-50 at 7%`<br>`#[0-9a-f]{8}`/)
  })
})
