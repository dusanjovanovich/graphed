// How long the app takes to start, in the dev server and in the built site:
//   pnpm --filter @graphed/web measure:start [--runs 3] [--clean] [--only dev|preview] [--settle ms]
// It starts `vite` and `vite preview` (after pnpm build; skipped without a
// build) on free ports, opens a few pages in Chromium and WebKit (when
// installed; the built site in Chromium only), each in a fresh browser context, and times the handover: the
// moment the first frame (`#first-frame`, painted before any script) is
// marked done or removed, from the start of the navigation. The first visit
// to a page is the cold one (the server transforms what it serves for the
// first time); the median is over the visits after it. `--clean` empties
// Vite's dependency cache first, so the dev server pre-bundles again;
// `--settle` waits that long after the server answers before the first
// visit, as a person opening the page a moment later would.
// Not a gate: numbers depend on the machine.
/// <reference lib="dom" />
/* oxlint-disable no-await-in-loop, no-console -- a script: pages are timed one after another and the table is its output */
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

import { chromium, webkit, type Browser, type BrowserType } from '@playwright/test'

const APP = join(import.meta.dirname, '..')
const PAGES = ['/', '/graph/build', '/graph/run/bfs', '/graph/learn/bfs', '/tree/learn/cpp']

const { values: args } = parseArgs({
  options: {
    runs: { type: 'string', default: '3' },
    clean: { type: 'boolean', default: false },
    only: { type: 'string' },
    settle: { type: 'string', default: '0' },
  },
})
const RUNS = Math.max(1, Number(args.runs))

type Row = {
  server: string
  browser: string
  page: string
  first: number | null
  median: number | null
  failed: number
  requests: number | null
  kB: number | null
}

// a port nothing listens on, for --strictPort
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(0, () => {
      const address = probe.address()
      const port = typeof address === 'object' && address ? address.port : 0
      probe.close(() => resolve(port))
    })
  })
}

// starts a Vite command and waits for its first answer; resolves with the
// process and how long it took to answer
async function startServer(command: 'dev' | 'preview', port: number) {
  const viteArgs = command === 'dev' ? [] : ['preview']
  const started = performance.now()
  const child = spawn(
    'pnpm',
    ['exec', 'vite', ...viteArgs, '--port', String(port), '--strictPort'],
    {
      cwd: APP,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
  let log = ''
  child.stdout.on('data', (chunk: Buffer) => (log += chunk.toString()))
  child.stderr.on('data', (chunk: Buffer) => (log += chunk.toString()))
  const deadline = Date.now() + 120_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`vite ${command} exited:\n${log}`)
    const ok = await fetch(`http://localhost:${port}/`).then(
      (response) => response.ok,
      () => false,
    )
    if (ok) return { child, ready: performance.now() - started, log: () => log }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  stop(child)
  throw new Error(`vite ${command} did not answer in two minutes:\n${log}`)
}

function stop(child: ChildProcess) {
  if (child.pid !== undefined && child.exitCode === null) process.kill(-child.pid, 'SIGTERM')
}

// runs before the page's own scripts: notes when the first frame hands over
declare global {
  interface Window {
    handover?: number
  }
}
function watchHandover() {
  let seen = false
  const check = () => {
    const frame = document.getElementById('first-frame')
    if (frame) seen = true
    if (seen && (!frame || 'done' in frame.dataset)) {
      window.handover = performance.timeOrigin + performance.now()
      observer.disconnect()
    }
  }
  const observer = new MutationObserver(check)
  observer.observe(document, { subtree: true, childList: true, attributes: true })
}

async function visit(browser: Browser, url: string) {
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const page = await context.newPage()
  await page.addInitScript(watchHandover)
  let requests = 0
  page.on('request', () => requests++)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  // from the click on the link, so a reload on the way (the dev server
  // pre-bundling a dependency it hadn't seen) counts
  const start = Date.now()
  await page.goto(url)
  try {
    await page.waitForFunction(() => window.handover !== undefined, null, { timeout: 30_000 })
  } catch (error) {
    await context.close()
    // a page that never starts is reported, and the others still measured
    const reasons = [...new Set(errors)].slice(0, 3).join('; ')
    console.warn(`${url} never handed over: ${reasons || String(error)}`)
    return null
  }
  const { handover, bytes } = await page.evaluate(() => ({
    handover: window.handover ?? 0,
    bytes: performance
      .getEntriesByType('resource')
      .concat(performance.getEntriesByType('navigation'))
      .reduce(
        (sum, entry) =>
          sum + (entry instanceof PerformanceResourceTiming ? entry.encodedBodySize : 0),
        0,
      ),
  }))
  await context.close()
  return { ms: Math.round(handover - start), requests, kB: Math.round(bytes / 1024) }
}

const median = (list: number[]) => {
  if (list.length === 0) return null
  const sorted = list.toSorted((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)] ?? null
}

type Visit = Awaited<ReturnType<typeof visit>>

// one page's visits as a row of the table; the first is the cold one
function summarize(row: Pick<Row, 'server' | 'browser' | 'page'>, visits: Visit[]): Row {
  const [first, ...rest] = visits
  return {
    ...row,
    first: first?.ms ?? null,
    median: median(rest.flatMap((v) => (v ? [v.ms] : []))),
    failed: visits.filter((v) => v === null).length,
    requests: first?.requests ?? null,
    // WebKit's resource timing doesn't tell what came over the network
    kB: row.browser === 'webkit' ? null : (first?.kB ?? null),
  }
}

async function measure(server: string, base: string, types: [string, BrowserType][]) {
  const rows: Row[] = []
  for (const [name, type] of types) {
    // the built site's CSP upgrades requests to https, and WebKit does
    // that for localhost too, so it can't load the preview
    if (server === 'preview' && name === 'webkit') continue
    const browser = await type.launch()
    for (const page of PAGES) {
      const visits: Visit[] = []
      for (let run = 0; run < RUNS; run++) visits.push(await visit(browser, base + page))
      rows.push(summarize({ server, browser: name, page }, visits))
    }
    await browser.close()
  }
  return rows
}

// the browsers Playwright has installed
async function browsers(): Promise<[string, BrowserType][]> {
  const found: [string, BrowserType][] = []
  for (const [name, type] of [
    ['chromium', chromium],
    ['webkit', webkit],
  ] as const) {
    try {
      await (await type.launch()).close()
      found.push([name, type])
    } catch {
      console.warn(`${name} is not installed: skipped`)
    }
  }
  return found
}

const types = await browsers()
const rows: Row[] = []
const ready: string[] = []
for (const server of ['dev', 'preview'] as const) {
  if (args.only !== undefined && args.only !== server) continue
  if (server === 'preview' && !existsSync(join(APP, 'dist/index.html'))) {
    console.warn('no build in apps/web/dist: the built site is skipped (pnpm build)')
    continue
  }
  if (server === 'dev' && args.clean)
    rmSync(join(APP, 'node_modules/.vite'), { recursive: true, force: true })
  const port = await freePort()
  const { child, ready: ms, log } = await startServer(server, port)
  ready.push(`${server}: answered in ${Math.round(ms)} ms`)
  await new Promise((resolve) => setTimeout(resolve, Number(args.settle)))
  try {
    rows.push(...(await measure(server, `http://localhost:${port}`, types)))
  } finally {
    stop(child)
  }
  // what the dev server said about pre-bundling while the pages loaded
  const optimized = log()
    .split('\n')
    .filter((line) => /optimiz|reload|depend/i.test(line))
  if (optimized.length > 0) console.log(`${server} log:\n  ${optimized.join('\n  ')}`)
}

console.log(ready.join('\n'))
console.table(
  rows.map((row) => ({
    server: row.server,
    browser: row.browser,
    page: row.page,
    'first (ms)': row.first ?? 'failed',
    [`median of ${RUNS - 1} more (ms)`]: row.median ?? '',
    failed: row.failed || '',
    requests: row.requests ?? '',
    kB: row.kB ?? '',
  })),
)
