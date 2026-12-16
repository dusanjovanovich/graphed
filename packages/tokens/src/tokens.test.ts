import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { blend, parse, wcagContrast } from 'culori'
import { describe, expect, it } from 'vitest'

import {
  coreTokens,
  cssVar,
  isThemeMode,
  prePaintScript,
  resolveTheme,
  semanticTokens,
  themeColors,
  themes,
  THEME_STORAGE_KEY,
  type SemanticToken,
  type Theme,
  vizTokens,
} from './tokens'

const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8')

// `--name: value;` declarations of a CSS file (comments removed).
function declarations(css: string): Map<string, string> {
  const map = new Map<string, string>()
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const [, name, value] of clean.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    map.set(name!, value!.trim())
  }
  return map
}

const primitives = declarations(read('primitives.css'))
const coreVars: Record<Theme, Map<string, string>> = {
  dark: declarations(read('themes/dark.css')),
  light: declarations(read('themes/light.css')),
}
// viz.css: the dark block (also the default, :root) then the light one
const [vizDark = '', vizLight = ''] = read('viz.css').split(":root[data-theme='light']")
const vizVars: Record<Theme, Map<string, string>> = {
  dark: declarations(vizDark),
  light: declarations(vizLight),
}
const themeVars: Record<Theme, Map<string, string>> = {
  dark: new Map([...coreVars.dark, ...vizVars.dark]),
  light: new Map([...coreVars.light, ...vizVars.light]),
}

// Resolves var(--x) chains down to a color literal.
function color(theme: Theme, token: string): string {
  let value = themeVars[theme].get(token) ?? primitives.get(token)
  for (let i = 0; value?.startsWith('var(') && i < 10; i++) {
    const name = value.slice(6, -1)
    value = themeVars[theme].get(name) ?? primitives.get(name)
  }
  if (!value) throw new Error(`${theme}: --${token} is not defined`)
  return value
}

describe('theme contract', () => {
  it.each(themes)('%s defines every core token, and nothing else', (theme) => {
    const defined = [...coreVars[theme].keys()]
    expect(defined.toSorted()).toEqual([...coreTokens].toSorted())
  })

  it.each(themes)('viz.css defines every viz token for %s, and nothing else', (theme) => {
    const defined = [...vizVars[theme].keys()]
    expect(defined.toSorted()).toEqual([...vizTokens].toSorted())
  })

  it('only references primitives that exist', () => {
    for (const theme of themes) {
      for (const token of semanticTokens) expect(() => color(theme, token)).not.toThrow()
    }
  })

  it('exposes every semantic token as a Tailwind color', () => {
    const tailwind = read('tailwind.css')
    for (const token of semanticTokens) {
      expect(tailwind).toContain(`--color-${token}: var(--${token});`)
    }
  })

  it('keeps every corner square', () => {
    const radii = [...declarations(read('tailwind.css'))].filter(([n]) => n.startsWith('radius'))
    expect(radii.length).toBeGreaterThan(0)
    for (const [, value] of radii) expect(value).toBe('0px')
  })
})

// [foreground, background, minimum ratio]. Text needs 4.5:1 (WCAG AA);
// meaningful graphics and control boundaries need 3:1 (WCAG 1.4.11).
const TEXT = 4.5
const GRAPHIC = 3
const pairs: [SemanticToken, SemanticToken, number][] = [
  ['foreground', 'surface-1', TEXT],
  ['foreground', 'surface-2', TEXT],
  ['foreground', 'surface-3', TEXT],
  ['muted-foreground', 'surface-1', TEXT],
  ['muted-foreground', 'surface-2', TEXT],
  ['primary-foreground', 'primary', TEXT],
  ['selected-foreground', 'selected', TEXT],
  ['topbar-foreground', 'topbar', TEXT],
  ['destructive', 'surface-2', TEXT],
  // display text on the frame and on the canvas
  ['accent-violet', 'surface-1', TEXT],
  ['accent-flame', 'surface-1', TEXT],
  ['accent-flame', 'surface-2', TEXT],
  ['accent-amber', 'surface-1', TEXT],
  ['accent-pink', 'surface-1', TEXT],
  ['accent-violet', 'canvas', TEXT],
  ['accent-flame', 'canvas', TEXT],
  ['accent-amber', 'canvas', TEXT],
  ['accent-pink', 'canvas', TEXT],
  // code listings: on the frame (Learn), a pane (Run) and the current line
  ['code-keyword', 'surface-1', TEXT],
  ['code-keyword', 'surface-2', TEXT],
  ['code-keyword', 'selected', TEXT],
  ['code-type', 'surface-1', TEXT],
  ['code-type', 'surface-2', TEXT],
  ['code-type', 'selected', TEXT],
  ['code-function', 'surface-1', TEXT],
  ['code-function', 'surface-2', TEXT],
  ['code-function', 'selected', TEXT],
  ['code-string', 'surface-1', TEXT],
  ['code-string', 'surface-2', TEXT],
  ['code-string', 'selected', TEXT],
  ['code-number', 'surface-1', TEXT],
  ['code-number', 'surface-2', TEXT],
  ['code-number', 'selected', TEXT],
  ['code-comment', 'surface-1', TEXT],
  ['code-comment', 'surface-2', TEXT],
  ['code-comment', 'selected', TEXT],
  ['code-preprocessor', 'surface-1', TEXT],
  ['code-preprocessor', 'surface-2', TEXT],
  ['code-preprocessor', 'selected', TEXT],
  ['code-operator', 'surface-1', TEXT],
  ['code-operator', 'surface-2', TEXT],
  ['code-operator', 'selected', TEXT],
  // node labels sit inside the disc
  ['node-foreground', 'node', TEXT],
  ['node-on-role', 'node-current', TEXT],
  ['node-on-role', 'node-done', TEXT],
  ['node-on-red', 'node-red', TEXT],
  ['node-on-black', 'node-black', TEXT],
  // the inner ring of a black node
  ['node-on-black', 'node-black', GRAPHIC],
  ['border-strong', 'surface-2', GRAPHIC],
  ['ring', 'surface-2', GRAPHIC],
  ['ring', 'canvas', GRAPHIC],
  ['indicator', 'surface-1', GRAPHIC],
  ['primary', 'surface-2', GRAPHIC],
  ['node-ring', 'canvas', GRAPHIC],
  ['node-selected', 'canvas', GRAPHIC],
  ['node-current', 'canvas', GRAPHIC],
  ['node-frontier', 'canvas', GRAPHIC],
  ['node-visited', 'canvas', GRAPHIC],
  ['node-red', 'canvas', GRAPHIC],
  ['node-done', 'canvas', GRAPHIC],
  ['edge-rejected', 'canvas', GRAPHIC],
  ['node-rejected', 'canvas', GRAPHIC],
  // node-black against node is not required to reach 3:1: the inner ring
  // (node-on-black) carries the difference.
  ['edge', 'canvas', GRAPHIC],
  ['edge-active', 'canvas', GRAPHIC],
  ['edge-tree', 'canvas', GRAPHIC],
]

describe('contrast', () => {
  for (const theme of themes) {
    it.each(pairs)(`${theme}: %s on %s`, (fg, bg, minimum) => {
      const ratio = wcagContrast(color(theme, fg), color(theme, bg))
      expect(ratio, `${fg} on ${bg} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(minimum)
    })
  }
})

describe('roles stay apart', () => {
  for (const theme of themes) {
    it(`${theme}: a red node is not the selection colour`, () => {
      expect(themeVars[theme].get('node-red')).not.toBe(themeVars[theme].get('node-selected'))
    })
  }
})

// A state layer, `color-mix(in oklch, var(--x) N%, transparent)`, laid
// over a surface: the color the eye gets.
function layered(theme: Theme, layer: SemanticToken, surface: SemanticToken) {
  const mix = /color-mix\(in oklch, var\(--([a-z0-9-]+)\) (\d+)%, transparent\)/.exec(
    themeVars[theme].get(layer) ?? '',
  )
  if (!mix) throw new Error(`${theme}: --${layer} is not a state layer`)
  const wash = { ...parse(color(theme, mix[1]!))!, alpha: Number(mix[2]) / 100 }
  return blend([color(theme, surface), wash])
}

// Hover and pressed must stay visible, and keep text readable, on every
// surface a control sits on.
describe('state layers', () => {
  const surfaces: SemanticToken[] = ['surface-1', 'surface-2', 'surface-3', 'canvas']
  for (const theme of themes) {
    describe(`${theme} theme`, () => {
      it.each(surfaces)('text stays readable on hover and pressed over %s', (surface) => {
        for (const layer of ['hover', 'pressed'] as const) {
          const under = layered(theme, layer, surface)
          expect(wcagContrast(color(theme, 'foreground'), under)).toBeGreaterThanOrEqual(TEXT)
          expect(wcagContrast(color(theme, 'muted-foreground'), under)).toBeGreaterThanOrEqual(TEXT)
        }
      })

      it.each(surfaces)('pressed is darker or lighter than hover over %s', (surface) => {
        const hover = wcagContrast(layered(theme, 'hover', surface), color(theme, surface))
        const pressed = wcagContrast(layered(theme, 'pressed', surface), color(theme, surface))
        expect(pressed).toBeGreaterThan(hover)
        expect(hover).toBeGreaterThan(1.04)
      })
    })
  }
})

describe('theme helpers', () => {
  it('validates and resolves modes', () => {
    expect(isThemeMode('system')).toBe(true)
    expect(isThemeMode('sepia')).toBe(false)
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(cssVar('canvas')).toBe('var(--canvas)')
  })
})

describe('prePaintScript', () => {
  // Runs the script against a fake document and storage.
  function run(stored: string | null, prefersDark = true, storageThrows = false) {
    const element = { dataset: {} as Record<string, string>, style: { colorScheme: '' } }
    const meta = { content: '' }
    const env = {
      localStorage: {
        getItem: (key: string) => {
          if (storageThrows) throw new Error('blocked')
          return key === THEME_STORAGE_KEY ? stored : null
        },
      },
      matchMedia: () => ({ matches: prefersDark }),
      document: { documentElement: element, querySelector: () => meta },
    }
    // the script ships as an inline string, so the test runs exactly that string
    // oxlint-disable-next-line typescript/no-implied-eval
    new Function('localStorage', 'matchMedia', 'document', prePaintScript)(
      env.localStorage,
      env.matchMedia,
      env.document,
    )
    return Object.assign(element, { meta })
  }

  it('applies the stored theme', () => {
    expect(run('"light"').dataset['theme']).toBe('light')
    expect(run('"dark"').style.colorScheme).toBe('dark')
  })

  it('colours the browser chrome like the theme', () => {
    expect(run('"light"').meta.content).toBe(themeColors.light)
    expect(run(null, false).meta.content).toBe(themeColors.dark)
  })

  it('follows the system for "system"', () => {
    expect(run('"system"', false).dataset['theme']).toBe('light')
    expect(run('"system"', true).dataset['theme']).toBe('dark')
  })

  it('falls back to dark for missing, bad or blocked storage', () => {
    expect(run(null).dataset['theme']).toBe('dark')
    // dark even when the system prefers light: dark is the default, not "system"
    expect(run(null, false).dataset['theme']).toBe('dark')
    expect(run('{oops').dataset['theme']).toBe('dark')
    expect(run('"sepia"').dataset['theme']).toBe('dark')
    expect(run(null, true, true).dataset['theme']).toBe('dark')
  })
})
