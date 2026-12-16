// The semantic token contract, in two parts. Every theme (themes/*.css)
// defines each core token; viz.css defines each viz token for every theme.
// tailwind.css exposes all of them as color utilities (bg-*, text-*,
// fill-*, …). The contract test (tokens.test.ts) enforces it.

// The design system's own: reusable without the visualization.
export const coreTokens = [
  // layers
  'scrim',
  'surface-1',
  'surface-2',
  'surface-3',
  'canvas',
  'canvas-dot',
  'topbar',
  'topbar-foreground',
  'topbar-hover',
  // text and lines
  'foreground',
  'muted-foreground',
  'border-subtle',
  'border-strong',
  // interaction
  'hover',
  'pressed',
  'selected',
  'selected-foreground',
  'indicator',
  'primary',
  'primary-hover',
  'primary-pressed',
  'primary-foreground',
  'ring',
  // display text accents
  'accent-violet',
  'accent-flame',
  'accent-amber',
  'accent-pink',
  // code listings: syntax colours (plain text is foreground, punctuation
  // muted-foreground)
  'code-keyword',
  'code-type',
  'code-function',
  'code-string',
  'code-number',
  'code-comment',
  'code-preprocessor',
  'code-operator',
  // status
  'destructive',
  'success',
  'warning',
] as const

// The structures' looks on the canvas (viz.css).
export const vizTokens = [
  'node',
  'node-ring',
  'node-foreground',
  'node-on-role',
  'node-selected',
  'node-current',
  'node-frontier',
  'node-visited',
  'node-done',
  'node-rejected',
  'node-red',
  'node-on-red',
  'node-black',
  'node-on-black',
  'edge',
  'edge-active',
  'edge-tree',
  'edge-rejected',
  'edge-frontier',
  'edge-visited',
  'edge-selected',
] as const

export const semanticTokens = [...coreTokens, ...vizTokens] as const

export type SemanticToken = (typeof semanticTokens)[number]

// For SVG attributes and inline styles that can't use a Tailwind class.
export function cssVar(token: SemanticToken): string {
  return `var(--${token})`
}

export const themes = ['dark', 'light'] as const
export type Theme = (typeof themes)[number]

export const themeModes = ['dark', 'light', 'system'] as const
export type ThemeMode = (typeof themeModes)[number]

export const DEFAULT_THEME_MODE: ThemeMode = 'dark'

// Shared with the pre-paint script below, so both read the same value.
export const THEME_STORAGE_KEY = 'graphed:theme:v2'

export function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (themeModes as readonly string[]).includes(value)
}

export function resolveTheme(mode: ThemeMode, prefersDark: boolean): Theme {
  if (mode === 'system') return prefersDark ? 'dark' : 'light'
  return mode
}

// The browser's own chrome (the address bar, the task switcher) in each
// theme's top-bar colour, so it continues the page's top bar. Hex because
// <meta name="theme-color"> can't read CSS variables; palette.test.ts
// checks them against the tokens.
export const themeColors: Record<Theme, string> = { dark: '#0b0916', light: '#f5f4f9' }

// Runs in <head> before the first paint, so the page never flashes the
// wrong theme, and the browser's chrome matches it. It must stay tiny and
// must never throw. The value is JSON,
// as written by useLocalStorage.
export const prePaintScript = `(function(){var m;try{m=JSON.parse(localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)}))}catch(e){}if(m!=="dark"&&m!=="light"&&m!=="system")m=${JSON.stringify(
  DEFAULT_THEME_MODE,
)};if(m==="system")m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var d=document.documentElement;d.dataset.theme=m;d.style.colorScheme=m;var c=document.querySelector('meta[name="theme-color"]');if(c)c.content=${JSON.stringify(
  themeColors,
)}[m]})()`
