import { clampChroma, displayable, formatHex, formatHex8, parse, wcagLuminance } from 'culori'

import { rampDocs, tokenDocs } from './roles'
import { coreTokens, vizTokens, type SemanticToken, type Theme } from './tokens'

// PALETTE.md and its swatches (palette/*.svg), generated from the CSS so
// the doc can't drift: `pnpm --filter @graphed/tokens palette` writes
// them, and palette.test.ts fails when they are stale. GitHub renders the
// SVGs as images, so every colour is a visible rectangle beside its codes.

type Read = (file: string) => string
type Files = Map<string, string>

// `--name: value;` declarations, comments removed
function declarations(css: string): Map<string, string> {
  const map = new Map<string, string>()
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const [, name, value] of clean.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    if (name && value) map.set(name, value.trim())
  }
  return map
}

interface Resolved {
  // as written in the theme: `ink-900`, `oklch(…)`, `ink-50 at 7%`
  source: string
  // the final colour as oklch(), with its alpha when it has one
  oklch: string
  hex: string
  alpha: number
  // outside sRGB: the hex is the nearest displayable colour
  clipped: boolean
}

const MIX = /^color-mix\(in oklch, var\(--([a-z0-9-]+)\) (\d+(?:\.\d+)?)%, transparent\)$/
const VAR = /^var\(--([a-z0-9-]+)\)$/
const round = (n: number) => String(Math.round(n * 100) / 100)

// a colour literal, seen through `alpha` (from color-mix with transparent)
function literal(value: string, alpha: number): Omit<Resolved, 'source'> {
  const color = parse(value)
  if (!color) throw new Error(`not a colour: ${value}`)
  const a = (color.alpha ?? 1) * alpha
  const shown = clampChroma({ ...color, alpha: a }, 'oklch')
  const opaque = value.replace(/\s*\/\s*[\d.]+%?\)$/, ')')
  return {
    oklch: a < 1 ? opaque.replace(/\)$/, ` / ${round(a)})`) : opaque,
    hex: a < 1 ? formatHex8(shown) : formatHex(shown),
    alpha: a,
    clipped: !displayable(color),
  }
}

// follows var() and color-mix(… transparent) down to a colour literal
function resolver(vars: Map<string, string>) {
  const follow = (value: string, alpha: number): Omit<Resolved, 'source'> => {
    const ref = VAR.exec(value)?.[1]
    if (ref) return follow(vars.get(ref) ?? '', alpha)
    const [, mixed, percent] = MIX.exec(value) ?? []
    if (mixed && percent) return follow(vars.get(mixed) ?? '', (alpha * Number(percent)) / 100)
    return literal(value, alpha)
  }
  // a declared variable (`surface-1`), described by its own value
  return (name: string): Resolved => {
    const value = vars.get(name) ?? ''
    const [, mixed, percent] = MIX.exec(value) ?? []
    const source = VAR.exec(value)?.[1] ?? (mixed ? `${mixed} at ${percent}%` : value)
    return { source, ...follow(value, 1) }
  }
}

const svg = (width: number, height: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="ui-monospace, monospace" font-size="11" text-anchor="middle">${body}</svg>\n`

// text that reads on a swatch: dark on light colours, light on dark ones
const onSwatch = (hex: string) => (wcagLuminance(hex) > 0.35 ? '#15121f' : '#f5f3fa')

function rampSvg(steps: readonly [string, Resolved][]): string {
  const size = 56
  const cells = steps.map(([step, color], i) => {
    const x = i * size
    return (
      `<rect x="${x}" y="0" width="${size}" height="${size}" fill="${color.hex}"/>` +
      `<text x="${x + size / 2}" y="${size / 2 + 4}" fill="${onSwatch(color.hex)}">${step}</text>`
    )
  })
  return svg(steps.length * size, size, cells.join(''))
}

// One token: dark on the left, light on the right, each over its theme's
// frame, so a translucent state layer shows as it does on screen.
function tokenSvg(colors: Record<Theme, Resolved>, frames: Record<Theme, Resolved>): string {
  const half = (x: number, theme: Theme) =>
    `<rect x="${x}" y="0" width="48" height="24" fill="${frames[theme].hex}"/>` +
    `<rect x="${x + 4}" y="4" width="40" height="16" fill="${colors[theme].hex.slice(0, 7)}"` +
    (colors[theme].alpha < 1 ? ` fill-opacity="${round(colors[theme].alpha)}"` : '') +
    // a hairline, so a colour equal to its frame still shows its edge
    ' stroke="#7a788a" stroke-opacity="0.6"/>'
  return svg(96, 24, half(0, 'dark') + half(48, 'light'))
}

const codes = (color: Resolved) =>
  `\`${color.source}\`<br>\`${color.hex}\`${color.clipped ? ' (clipped to sRGB)' : ''}`

function rampSection(primitives: Map<string, string>, files: Files): string[] {
  const resolve = resolver(primitives)
  const ramps = new Map<string, [string, Resolved][]>()
  for (const name of primitives.keys()) {
    const [, ramp, step] = /^([a-z]+)-(\d+)$/.exec(name) ?? []
    if (ramp && step) ramps.set(ramp, [...(ramps.get(ramp) ?? []), [step, resolve(name)]])
  }
  const lines: string[] = []
  for (const [ramp, steps] of ramps) {
    files.set(`palette/ramp-${ramp}.svg`, rampSvg(steps))
    lines.push(
      `### ${ramp}`,
      '',
      `${rampDocs[ramp] ?? ''}.`,
      '',
      `![${ramp} ramp](palette/ramp-${ramp}.svg)`,
      '',
      '| Step | OKLCH | Hex |',
      '| ---- | ----- | --- |',
    )
    for (const [step, c] of steps)
      lines.push(`| \`${ramp}-${step}\` | \`${c.oklch}\` | \`${c.hex}\` |`)
    lines.push('')
  }
  return lines
}

function tokenSection(
  tokens: readonly SemanticToken[],
  resolve: Record<Theme, (value: string) => Resolved>,
  files: Files,
): string[] {
  const frames = {
    dark: resolve.dark('surface-1'),
    light: resolve.light('surface-1'),
  }
  const lines: string[] = []
  const groups = new Map<string, SemanticToken[]>()
  for (const token of tokens) {
    const group = tokenDocs[token].group
    groups.set(group, [...(groups.get(group) ?? []), token])
  }
  for (const [group, members] of groups) {
    lines.push(
      `### ${group}`,
      '',
      '| | Token | Role | Dark | Light |',
      '| --- | --- | --- | --- | --- |',
    )
    for (const token of members) {
      const colors = {
        dark: resolve.dark(token),
        light: resolve.light(token),
      }
      files.set(`palette/${token}.svg`, tokenSvg(colors, frames))
      const swatch = `![${token}](palette/${token}.svg)`
      lines.push(
        `| ${swatch} | \`${token}\` | ${tokenDocs[token].role} | ${codes(colors.dark)} | ${codes(colors.light)} |`,
      )
    }
    lines.push('')
  }
  return lines
}

const intro = [
  '# Palette',
  '',
  '<!-- Generated by `pnpm --filter @graphed/tokens palette` from src/*.css. Do not edit. -->',
  '',
  'The colours of `@graphed/tokens`, generated from the CSS. Three tiers: **primitives** (raw OKLCH',
  'ramps, the same in every theme), **semantic tokens** (what components use; each theme maps them',
  'to primitives) and a Tailwind utility for every token (`bg-surface-2`, `text-muted-foreground`,',
  '`fill-node-current`). Hex values are the sRGB equivalents, for tools that don’t read OKLCH.',
  '',
  '## Primitives',
  '',
]

export function palette(read: Read): Files {
  const primitives = declarations(read('primitives.css'))
  const [vizDark = '', vizLight = ''] = read('viz.css').split(":root[data-theme='light']")
  const theme = (file: string, viz: string) =>
    resolver(new Map([...primitives, ...declarations(read(file)), ...declarations(viz)]))
  const resolve = {
    dark: theme('themes/dark.css', vizDark),
    light: theme('themes/light.css', vizLight),
  }
  const files: Files = new Map()
  const lines = [
    ...intro,
    ...rampSection(primitives, files),
    '## Core tokens',
    '',
    'themes/dark.css and themes/light.css. Each swatch shows dark on the left and light on the right, over that theme’s frame (`surface-1`).',
    '',
    ...tokenSection(coreTokens, resolve, files),
    '## Visualization tokens',
    '',
    'viz.css: how structures look on the canvas. A project without a canvas can leave them out.',
    '',
    ...tokenSection(vizTokens, resolve, files),
  ]
  files.set(
    'PALETTE.md',
    lines
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n',
  )
  return files
}
