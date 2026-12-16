import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'

import { describe, expect, it } from 'vitest'

import { themeColors } from '@graphed/tokens'

import { STOPS } from '../src/features/landing/graph'
import { firstFrame, frameScript, frameTexts, withAppFrame, type FrameTexts } from './first-frame'

const catalog = (locale: string) =>
  JSON.parse(
    readFileSync(join(import.meta.dirname, '..', 'messages', `${locale}.json`), 'utf8'),
  ) as Record<string, string>

const en = frameTexts(catalog('en'))
const de = frameTexts(catalog('de'))
const texts = { en, de, 'sr-Latn': frameTexts(catalog('sr-Latn')), 'sr-Cyrl': en }

// runs the frame's script against a page at `path` whose visitor stored
// `stored` and whose browser asks for `languages`: what each text became,
// and whether the frame was marked as the app's
function run(
  script: string,
  { path = '/', hash = '', stored = null as string | null, languages = ['en'], done = false },
) {
  const items = (['line1', 'lead'] as const).map((key) => ({
    key,
    textContent: en[key],
    getAttribute: () => key,
  }))
  const attributes = new Map<string, string>()
  if (done) attributes.set('data-done', '')
  const frame = {
    isConnected: true,
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    hasAttribute: (name: string) => attributes.has(name),
    removeAttribute: (name: string) => attributes.delete(name),
    querySelectorAll: () => items,
  }
  let listener: (event: unknown) => void = () => undefined
  let timeout: () => void = () => undefined
  runInNewContext(script, {
    document: { getElementById: () => frame },
    localStorage: { getItem: () => stored },
    navigator: { languages },
    location: { pathname: path, hash },
    window: { addEventListener: (_type: string, fn: typeof listener) => (listener = fn) },
    setTimeout: (fn: typeof timeout) => (timeout = fn),
  })
  return {
    texts: Object.fromEntries(items.map((item) => [item.key, item.textContent])),
    app: attributes.has('data-app'),
    elsewhere: attributes.has('data-elsewhere'),
    get slow() {
      return attributes.has('data-slow')
    },
    fireError: (tagName: string) => listener({ target: { tagName } }),
    elapse: () => timeout(),
  }
}

describe('the first frame', () => {
  it('shows the landing page’s opening: the headline, the small world and the header’s first step', () => {
    const page = firstFrame(en)
    for (const key of [
      'line1',
      'line2',
      'lead',
      'open',
      'hint',
      'here',
      'graphs',
      'go',
      'slow',
    ] satisfies (keyof FrameTexts)[])
      expect(page).toContain(en[key])
    expect(en.progress).toBe(`Step 1 of ${STOPS.length} · ${en.you}`)
    // a dot for every stop, each labelled
    const landing = page.replace(/<div class="ff-app[\s\S]*?<p class="ff-slow"/, '')
    expect(
      landing.match(/data-ff="(here|build|graphs|trees|keys|sets|run|learn|cpp|free|next|go)"/g),
    ).toHaveLength(STOPS.length)
  })

  it('shows the top bar’s logo and wordmark on the theme’s colours until the stylesheet arrives', () => {
    const page = firstFrame(en)
    expect(page).toMatch(
      /<div class="ff-splash"><span><svg [^>]*viewBox="0 0 24 24".*<\/svg><b>graphed<\/b><\/span><\/div>/,
    )
    const primitives = readFileSync(
      join(import.meta.dirname, '..', '..', '..', 'packages', 'tokens', 'src', 'primitives.css'),
      'utf8',
    )
    const primitive = (name: string) =>
      new RegExp(`--${name}:\\s*([^;]+);`).exec(primitives)![1]?.trim()
    expect(page).toContain(`background:${themeColors.dark};color:${primitive('ink-50')}`)
    expect(page).toContain(`color:${primitive('violet-400')}}`)
    expect(page).toContain(`background:${themeColors.light};color:${primitive('ink-900')}`)
    expect(page).toContain(`.ff-splash svg{color:${primitive('violet-600')}}`)
    expect(page).toContain('width:1.75rem;height:1.75rem')
    const css = readFileSync(join(import.meta.dirname, '..', 'src', 'index.css'), 'utf8')
    expect(css).toMatch(/#first-frame \.ff-splash \{\s*display: none;/)
  })

  it('is marked as the app’s on the app’s prerendered pages', () => {
    expect(withAppFrame(firstFrame(en))).toContain('<div id="first-frame" data-app')
  })

  it('draws the app’s frame with its words: the logo, the three views and the rail’s strip', () => {
    const app = /<div class="ff-app[\s\S]*?<p class="ff-slow"/.exec(firstFrame(en))?.[0] ?? ''
    expect(app).toContain('graphed</span>')
    for (const key of ['build', 'run', 'learn']) expect(app).toContain(`data-ff="${key}"`)
    // the rail is beside the canvas on a wide screen and under it on a phone
    expect(app).toContain('md:w-rail')
    expect(app).toContain('bg-dots')
  })

  it('picks the language as the app does: stored, then the browser’s, then English', () => {
    const script = frameScript(texts)
    expect(run(script, { stored: 'de' }).texts.line1).toBe(de.line1)
    expect(run(script, { path: '/graph/build', stored: 'de' }).texts.line1).toBe(de.line1)
    expect(run(script, { languages: ['fr-FR', 'de-AT'] }).texts.line1).toBe(de.line1)
    expect(run(script, { languages: ['sr'] }).texts.lead).toBe(texts['sr-Latn'].lead)
    expect(run(script, { stored: 'en', languages: ['de'] }).texts.line1).toBe(en.line1)
    expect(run(script, { languages: ['en-GB', 'de'] }).texts.line1).toBe(en.line1)
    expect(run(script, { languages: ['fr'] }).texts.line1).toBe(en.line1)
  })

  it('marks itself as the app’s anywhere but the landing page, and never throws', () => {
    const script = frameScript(texts)
    expect(run(script, { path: '/graph/build' }).app).toBe(true)
    expect(run(script, {}).app).toBe(false)
    expect(() =>
      runInNewContext(script, {
        document: {
          getElementById: () => {
            throw new Error('no DOM')
          },
        },
      }),
    ).not.toThrow()
  })

  it('shows no hero when the page opens on another node', () => {
    const script = frameScript(texts)
    expect(run(script, { hash: '#learn' }).elsewhere).toBe(true)
    expect(run(script, { hash: '#you' }).elsewhere).toBe(false)
    expect(run(script, { hash: '#nonsense' }).elsewhere).toBe(false)
    expect(run(script, {}).elsewhere).toBe(false)
    const app = run(script, { path: '/graph/build', hash: '#learn' })
    expect(app.app).toBe(true)
    expect(app.elsewhere).toBe(false)
    expect(run(script, { hash: '#learn', stored: 'de' }).texts.line1).toBe(de.line1)
  })

  it('says the app is slow when a script fails to load, or after ten seconds', () => {
    const script = frameScript(texts)
    const failed = run(script, {})
    expect(failed.slow).toBe(false)
    failed.fireError('SCRIPT')
    expect(failed.slow).toBe(true)
    const image = run(script, {})
    image.fireError('IMG')
    expect(image.slow).toBe(false)
    const late = run(script, { path: '/graph/build' })
    late.elapse()
    expect(late.slow).toBe(true)
  })

  it('stays quiet once the app has taken over', () => {
    const taken = run(frameScript(texts), { done: true })
    taken.elapse()
    taken.fireError('SCRIPT')
    expect(taken.slow).toBe(false)
  })

  it('fails the build when a text is missing', () => {
    expect(() => frameTexts({})).toThrow(/first frame: no landing_/)
  })
})
