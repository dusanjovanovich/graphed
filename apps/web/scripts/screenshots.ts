// Screenshots of the app for the landing page, in both themes:
//   pnpm --filter @graphed/web screenshots [name …]   (after pnpm build)
// With names (`structure-tree`), only those shots are taken again; with
// none, every shot and the social preview.
// It serves the production build, drives it with Playwright (as e2e does)
// and writes WebP files to src/features/landing/shots/, which are
// committed. WebP comes from Chromium's own encoder, so no image library
// is needed. Run it again when the app's look changes.
/// <reference lib="dom" />
/* oxlint-disable no-await-in-loop, no-console -- a script: one page takes the shots in order and says what it wrote */
import { spawn } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { chromium, type Page } from '@playwright/test'

const PORT = 4174
const BASE = `http://localhost:${PORT}`
const OUT = join(import.meta.dirname, '../src/features/landing/shots')
// the stored width of every shot; shown at about half that, so it's sharp
// on high-density screens. Each is also written at SMALL wide, for screens
// that show it small (a phone, a screen of standard density).
const WIDTH = 1440
const SMALL = 720
const THEMES = ['dark', 'light'] as const
// WebP quality: 0.82, lower for a shot that would pass its size budget
// (a page of many small nodes is mostly fine detail)
const QUALITY: Readonly<Record<string, number>> = {
  learn: 0.78,
  cpp: 0.78,
  'structure-btree': 0.72,
  'structure-trie': 0.72,
  'structure-segment-tree': 0.62,
}

// the shot shows the step, not a focused button: focus leaves it without a
// click that could land on something (the rail grows with the structures)
const unfocus = (page: Page) =>
  page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  })

const shots: Record<string, (page: Page) => Promise<void>> = {
  async build(page) {
    await page.goto(`${BASE}/graph/build`)
    await page.locator('[data-node-id]').first().waitFor()
  },
  async run(page) {
    await page.goto(`${BASE}/graph/build`)
    await page.getByRole('button', { name: 'Presets' }).click()
    await page.getByRole('menuitem', { name: 'Weighted', exact: true }).first().click()
    await page.getByRole('link', { name: 'Run' }).click()
    await page.getByRole('button', { name: /^Algorithm: / }).click()
    await page.getByRole('menuitemradio', { name: /^Dijkstra's shortest paths/ }).click()
    await page.getByRole('status', { name: 'Current step' }).waitFor()
    const next = page.getByRole('button', { name: 'Next step' })
    for (let i = 0; i < 14; i++) await next.click()
    // the shot shows the step, not a focused button
    await unfocus(page)
  },
  async learn(page) {
    await page.goto(`${BASE}/graph/learn/dijkstra`)
    await page.getByRole('heading', { name: /Dijkstra/, level: 1 }).waitFor()
  },
  async cpp(page) {
    await page.goto(`${BASE}/tree/learn/cpp`)
    await page.getByRole('heading', { name: /in C\+\+/, level: 1 }).waitFor()
  },
  // the landing page's "Pick what to build": one shot per structure
  async 'structure-graph'(page) {
    await page.goto(`${BASE}/graph/build`)
    await page.getByRole('button', { name: 'Presets' }).click()
    await page.getByRole('menuitem', { name: 'Weighted, directed', exact: true }).first().click()
    await page.locator('[data-node-id]').first().waitFor()
    await page.locator('[data-node-id]').nth(2).click()
    // the menu gave focus back to Presets: the shot shows the selection only
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    })
  },
  async 'structure-tree'(page) {
    await page.goto(`${BASE}/tree/run/rb-insert`)
    await page.getByRole('button', { name: 'Rebuild as a red-black tree' }).click()
    const status = page.getByRole('status', { name: 'Current step' })
    const next = page.getByRole('button', { name: 'Next step' })
    // a red under a red with a black uncle: the step that rotates
    for (let i = 0; i < 40 && !((await status.textContent()) ?? '').startsWith('Rotate'); i++)
      await next.click()
    await unfocus(page)
  },
  async 'structure-heap'(page) {
    await page.goto(`${BASE}/heap/run/heap-sort`)
    await page.getByRole('status', { name: 'Current step' }).waitFor()
    const next = page.getByRole('button', { name: 'Next step' })
    // past halfway: the sorted keys gather at the end, the rest still a heap
    for (let i = 0; i < 60; i++) await next.click()
    await unfocus(page)
  },
  async 'structure-btree'(page) {
    await page.goto(`${BASE}/btree/run/btree-insert`)
    await page.getByRole('status', { name: 'Current step' }).waitFor()
    const next = page.getByRole('button', { name: 'Next step' })
    // the third key's insert: a split that climbs, its middle key going up
    for (let i = 0; i < 17; i++) await next.click()
    await unfocus(page)
  },
  async 'structure-trie'(page) {
    await page.goto(`${BASE}/trie/run/trie-prefix`)
    await page.getByRole('status', { name: 'Current step' }).waitFor()
    const prefix = page.getByRole('textbox', { name: 'Prefix' })
    await prefix.fill('ca')
    await prefix.press('Enter')
    const next = page.getByRole('button', { name: 'Next step' })
    // a prefix listing midway: the walk down to "ca", three words found
    for (let i = 0; i < 3; i++) await next.click()
    await unfocus(page)
  },
  async 'structure-huffman'(page) {
    await page.goto(`${BASE}/huffman/run/huffman-build`)
    await page.getByRole('status', { name: 'Current step' }).waitFor()
    const next = page.getByRole('button', { name: 'Next step' })
    // the fifth merge: trees joined, the rest still waiting in the queue
    for (let i = 0; i < 11; i++) await next.click()
    await unfocus(page)
  },
  async 'structure-union-find'(page) {
    await page.goto(`${BASE}/union-find/run/uf-find`)
    await page.getByRole('status', { name: 'Current step' }).waitFor()
    const next = page.getByRole('button', { name: 'Next step' })
    // a path being compressed: the first element pointed at its root
    for (let i = 0; i < 2; i++) await next.click()
    await unfocus(page)
  },
  async 'structure-segment-tree'(page) {
    await page.goto(`${BASE}/segment-tree/run/segtree-query`)
    await page.getByRole('status', { name: 'Current step' }).waitFor()
    const next = page.getByRole('button', { name: 'Next step' })
    // a range query midway: nodes used whole, the edges split
    for (let i = 0; i < 9; i++) await next.click()
    await unfocus(page)
  },
}

// the shots named on the command line, or all of them
const wanted = process.argv.slice(2)
const chosen = Object.entries(shots).filter(
  ([name]) => wanted.length === 0 || wanted.includes(name),
)

// a PNG screenshot re-encoded as WebP, `wide` pixels wide, by the browser
async function webp(page: Page, png: Buffer, quality: number, wide = WIDTH): Promise<Buffer> {
  const data = await page.evaluate(
    async ({ src, width, level }) => {
      const image = new Image()
      image.src = src
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = Math.round((image.height * width) / image.width)
      canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
      return canvas.toDataURL('image/webp', level)
    },
    { src: `data:image/png;base64,${png.toString('base64')}`, width: wide, level: quality },
  )
  return Buffer.from(data.slice(data.indexOf(',') + 1), 'base64')
}

async function serve() {
  const server = spawn(
    'pnpm',
    ['exec', 'vite', 'preview', '--port', String(PORT), '--strictPort'],
    {
      stdio: 'ignore',
    },
  )
  for (let i = 0; i < 50; i++) {
    const up = await fetch(BASE).then(
      (response) => response.ok,
      () => false,
    )
    if (up) return server
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  server.kill()
  throw new Error(`The preview server didn't start on ${BASE}`)
}

// The social preview (og:image): the landing page's first screen at the
// size link previews use, as PNG, which every preview reader takes.
async function socialImage(browser: Awaited<ReturnType<typeof chromium.launch>>) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.addInitScript(() => localStorage.setItem('graphed:theme:v2', '"dark"'))
  await page.goto(`${BASE}/`)
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.waitForTimeout(1500)
  const file = join(import.meta.dirname, '../public/og-image.png')
  await writeFile(file, await page.screenshot())
  console.log(`wrote ${file}`)
  await page.close()
}

const server = await serve()
const browser = await chromium.launch()
try {
  for (const theme of THEMES) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    })
    await context.addInitScript(
      (value) => localStorage.setItem('graphed:theme:v2', JSON.stringify(value)),
      theme,
    )
    const page = await context.newPage()
    for (const [name, take] of chosen) {
      await take(page)
      // let the layout settle and the fit finish
      await page.waitForTimeout(600)
      const png = await page.screenshot()
      const quality = QUALITY[name] ?? 0.82
      for (const [file, width] of [
        [join(OUT, `${name}-${theme}.webp`), WIDTH],
        [join(OUT, `${name}-${theme}-${SMALL}.webp`), SMALL],
      ] as const) {
        await writeFile(file, await webp(page, png, quality, width))
        console.log(`wrote ${file}`)
      }
    }
    await context.close()
  }
  if (wanted.length === 0) await socialImage(browser)
} finally {
  await browser.close()
  server.kill()
}
