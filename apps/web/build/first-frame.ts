import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { themeColors } from '@graphed/tokens'

import { STOPS } from '../src/features/landing/graph.ts'
import { SPINE_HERO } from '../src/features/landing/overview.ts'

import { escape } from './escape.ts'
import {
  header,
  LANDING_KEYS,
  LANDING_STYLE,
  LOGO,
  opening,
  path,
  WORDMARK,
} from './first-frame-landing.ts'

// The page's first frame: plain HTML in index.html that paints with the
// stylesheet, before any script arrives, the way a phone app shows its
// launch screen. On `/` it is the landing page's header and hero, placed
// exactly where the page puts them (the world's camera on wide screens,
// the spine on phones), in the visitor's language; on the app's pages, the
// top bar with its words and the rail's strip around an empty canvas. It covers the page until the app has
// painted what it stands for, then fades (src/app/first-frame.ts).

const LOCALES = ['en', 'de', 'sr-Latn', 'sr-Cyrl'] as const
type FrameLocale = (typeof LOCALES)[number]

// the texts the frame shows, by the key its elements name in data-ff
const KEYS = { ...LANDING_KEYS, slow: 'landing_frameSlow' } as const
type FrameKey = keyof typeof KEYS
// the messages the first frame reads at build time (the i18n test counts them as used)
export const frameMessages: readonly string[] = Object.values(KEYS)
// a language's texts, by key
export type FrameTexts = Readonly<Record<string, string>>

const messagesDir = join(import.meta.dirname, '..', 'messages')

// One language's texts, from its catalog (sr-Cyrl is generated before a
// build, from sr-Latn). The progress line reads as the header's does on
// the first node.
export function frameTexts(
  messages: Readonly<Record<string, unknown>>,
  total: number = STOPS.length,
): FrameTexts {
  const text = (name: string) => {
    const message = messages[name]
    if (typeof message !== 'string') throw new Error(`first frame: no ${name}`)
    return message
  }
  const progress = text(KEYS.progress).replace('{index}', '1').replace('{total}', String(total))
  const texts = Object.fromEntries(Object.entries(KEYS).map(([key, name]) => [key, text(name)]))
  return { ...texts, progress: `${progress} · ${text(KEYS.you)}` }
}

export function allFrameTexts(): Record<FrameLocale, FrameTexts> {
  const read = (locale: FrameLocale): FrameTexts => {
    const catalog: unknown = JSON.parse(readFileSync(join(messagesDir, `${locale}.json`), 'utf8'))
    if (typeof catalog !== 'object' || catalog === null)
      throw new Error(`first frame: ${locale}.json is not a catalog`)
    return frameTexts(Object.fromEntries(Object.entries(catalog)))
  }
  return { en: read('en'), de: read('de'), 'sr-Latn': read('sr-Latn'), 'sr-Cyrl': read('sr-Cyrl') }
}

// The top bar's logo and wordmark, a little larger, in the middle on the
// theme's frame colour: what the frame shows until the stylesheet arrives
// (its classes mean nothing before that; the dev server loads the
// stylesheet with the scripts). The stylesheet hides it (src/index.css).
const SPLASH = `<div class="ff-splash"><span>${LOGO}<b>graphed</b></span></div>`

// a palette colour, read from the tokens' primitives (the splash paints
// before their stylesheet)
const primitivesCss = readFileSync(
  join(import.meta.dirname, '..', '..', '..', 'packages', 'tokens', 'src', 'primitives.css'),
  'utf8',
)
function primitive(name: string): string {
  const value = new RegExp(`--${name}:\\s*([^;]+);`).exec(primitivesCss)?.[1]
  if (!value) throw new Error(`first frame: no --${name} in the tokens' primitives`)
  return value.trim()
}
// the top bar's colours in each theme: the logo in the indicator colour,
// the wordmark in the foreground's
const SPLASH_COLORS = {
  dark: { logo: primitive('violet-400'), text: primitive('ink-50') },
  light: { logo: primitive('violet-600'), text: primitive('ink-900') },
}

// the layout rules the classes can't say: the switch between the two
// layouts (the landing page's own media query) and the world's geometry.
// The page also drops the world when a card is too tall for the window,
// which only measuring tells; every language's cards fit from about 640
// px, so a window shorter than that starts on the spine here too.
const SPATIAL =
  '(min-width: 64rem) and (min-height: 640px) and (prefers-reduced-motion: no-preference)'
const STYLE = `#first-frame{position:fixed;inset:0;z-index:60;overflow:hidden;transition:opacity 160ms ease-out}
.ff-splash{position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;background:${themeColors.dark};color:${SPLASH_COLORS.dark.text}}
.ff-splash span{display:flex;align-items:center;gap:.5rem;font:600 1.5rem/1 system-ui,sans-serif;letter-spacing:-.025em}
.ff-splash b{font-weight:inherit}
.ff-splash svg{width:1.75rem;height:1.75rem;color:${SPLASH_COLORS.dark.logo}}
:root[data-theme=light] .ff-splash{background:${themeColors.light};color:${SPLASH_COLORS.light.text}}
:root[data-theme=light] .ff-splash svg{color:${SPLASH_COLORS.light.logo}}
#first-frame[data-done]{opacity:0;pointer-events:none}
#first-frame .ff-world,#first-frame[data-app] .ff-landing,#first-frame:not([data-app]) .ff-app{display:none}
#first-frame[data-app] .ff-app{display:flex}
@media ${SPATIAL}{#first-frame .ff-world{display:block}#first-frame .ff-path{display:none}}
${LANDING_STYLE}
#first-frame[data-elsewhere] .ff-geo,#first-frame[data-elsewhere] .ff-path,#first-frame[data-elsewhere] [data-ff=progress]{visibility:hidden}
.ff-slow{display:none;position:absolute;z-index:2;inset-inline:0;bottom:2rem;text-align:center}
#first-frame[data-slow] .ff-slow{display:block}`

// The app's pages: the frame every view shares, with its words, so a slow
// connection shows where it is at once: the top bar with the logo and the
// three views (none marked, the page marks its own), the rail's strip beside
// the canvas (under it on a phone) and the dotted canvas. The classes are
// the real bar's and rail's, so nothing moves when the app takes over.
const TAB = 'flex items-center px-3 text-label text-muted-foreground'
function app(t: (key: 'build' | 'run' | 'learn') => string): string {
  return [
    '<div class="ff-app h-dvh flex-col">',
    '<div class="flex h-topbar shrink-0 items-center gap-2 border-b border-border-subtle bg-topbar px-3 text-topbar-foreground">',
    LOGO,
    WORDMARK,
    `<div class="ml-4 flex self-stretch max-md:hidden"><span class="${TAB}">${t('build')}</span><span class="${TAB}">${t('run')}</span><span class="${TAB}">${t('learn')}</span></div>`,
    '</div>',
    '<div class="flex min-h-0 flex-1 flex-col-reverse md:flex-row">',
    '<div class="h-rail shrink-0 border-t bg-surface-1 md:h-auto md:w-rail md:border-t-0 md:border-r"></div>',
    '<div class="flex-1 bg-dots"></div>',
    '</div></div>',
  ].join('')
}

const OPEN_TAG = '<div id="first-frame"'

// Both frames, the landing page's shown unless the frame is marked
// data-app (the app's prerendered pages are; the script marks it on any
// other address, since the offline copy is the same page for all), and a
// hidden line that says the app is slow to start, shown by the script when
// a script fails to load or the frame outstays ten seconds.
export function firstFrame(texts: FrameTexts): string {
  const t = (key: FrameKey) => `<span data-ff="${key}">${escape(texts[key] ?? '')}</span>`
  return [
    `<style>${STYLE}</style>`,
    '<noscript><style>#first-frame{display:none}</style></noscript>',
    `${OPEN_TAG} aria-hidden="true" inert class="bg-surface-1 text-foreground">`,
    SPLASH,
    `<div class="ff-landing">${header(t)}${opening(t)}${path(t, SPINE_HERO)}</div>`,
    app(t),
    `<p class="ff-slow" role="status"><span class="border border-border-subtle bg-surface-2 px-3 py-2 font-mono text-caption text-muted-foreground">${t('slow')}</span></p>`,
    '</div>',
  ].join('')
}

// a built page of the app, its frame marked as the app's
export function withAppFrame(html: string): string {
  return html.replace(OPEN_TAG, `${OPEN_TAG} data-app`)
}

// Runs right after the frame. On every address it watches for the app not
// starting (a script or preload that fails to load, or the frame still
// there after ten seconds) and then shows the frame's slow line, and it puts
// the frame's texts in the visitor's language, picked the way the app
// picks it (src/i18n/locale.ts): the stored choice, else the browser's languages,
// else English. Then, off the landing page, it marks the frame as the app's,
// and on the landing page it marks a page opened on another node (its hero
// isn't shown there). Tiny, and never throws.
export function frameScript(texts: Record<FrameLocale, FrameTexts>): string {
  const others = Object.fromEntries(Object.entries(texts).filter(([locale]) => locale !== 'en'))
  return `(function(){try{var f=document.getElementById("first-frame");var slow=function(){if(f.isConnected&&!f.hasAttribute("data-done")){f.setAttribute("data-slow","");f.removeAttribute("aria-hidden")}};window.addEventListener("error",function(e){var n=e.target&&e.target.tagName;if(n==="SCRIPT"||n==="LINK")slow()},true);setTimeout(slow,10000);var t=${JSON.stringify(others)},l=null,n,i,g;try{l=localStorage.getItem("graphed:locale:v1")}catch(e){}if(l!=="en"&&!t[l]){l=null;n=navigator.languages||[];for(i=0;i<n.length&&!l;i++){g=n[i].toLowerCase();if(g.indexOf("sr")===0)l=g.indexOf("cyrl")>0?"sr-Cyrl":"sr-Latn";else if(g.split("-")[0]==="en")l="en";else if(t[g.split("-")[0]])l=g.split("-")[0]}}var s=t[l];if(s){var e=f.querySelectorAll("[data-ff]");for(i=0;i<e.length;i++)e[i].textContent=s[e[i].getAttribute("data-ff")]}if(location.pathname!=="/"){f.setAttribute("data-app","");return}var h=location.hash.slice(1);if(h!=="you"&&${JSON.stringify(STOPS)}.indexOf(h)>=0)f.setAttribute("data-elsewhere","")}catch(e){}})()`
}

// a Learn page: the note's full text for readers without JavaScript, right
// before the frame (which the same readers' <noscript> hides)
export function withNoteFrame(html: string, note: { title: string; html: string }) {
  const article = `<noscript><article><h1>${escape(note.title)}</h1>${note.html}</article></noscript>`
  return html.replace(OPEN_TAG, `${article}${OPEN_TAG}`)
}
