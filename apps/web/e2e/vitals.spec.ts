import { expect, test } from '@playwright/test'

import { canvasSettled } from './helpers'

// @polish: each main page loads well for a reader on a mid-range phone. The
// production build is opened with the CPU slowed 4× (the network is the local
// preview's: its size is held by the route budgets in .size-limit.js), and the
// test holds three numbers to a budget:
// - the largest paint;
// - how far the layout shifts;
// - how long the main thread is blocked.
// It also reads the head a search engine reads. Accessibility is checked by axe
// in the flows; robots, the sitemap and each page's metadata by the build's
// own tests.

const pages = ['/', '/graph/build', '/graph/run/dijkstra', '/graph/learn/dijkstra', '/btree/build']

// The budgets: a largest paint of 2.5 s and a shift of 0.05 are the web's
// "good" thresholds. Blocking time is about 3× the most measured on a Mac
// (2026-12-16: 91–186 ms; largest paint 0.23–0.64 s, shift 0), for slower runners.
const LARGEST_PAINT_MS = 2500
const SHIFT = 0.05
const BLOCKING_MS = 600

type Vitals = { largestPaint: number; shift: number; blocking: number }

for (const path of pages) {
  test(`${path} loads within its budgets @polish`, async ({ page }) => {
    await page.addInitScript(() => {
      const vitals = { largestPaint: 0, shift: 0, blocking: 0 }
      Object.assign(window, { vitals })
      const watch = (type: string, take: (entry: PerformanceEntry) => void) =>
        new PerformanceObserver((list) => list.getEntries().forEach(take)).observe({
          type,
          buffered: true,
        })
      watch('largest-contentful-paint', (e) => (vitals.largestPaint = e.startTime))
      watch('layout-shift', (e) => {
        const shift = e as PerformanceEntry & { value: number; hadRecentInput: boolean }
        if (!shift.hadRecentInput) vitals.shift += shift.value
      })
      // total blocking time: what each long task holds the thread past 50 ms
      watch('longtask', (e) => (vitals.blocking += Math.max(0, e.duration - 50)))
    })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    await expect(page.locator('#main h1').first()).toBeAttached()
    if (/\/(build|run\/)/.test(path)) await canvasSettled(page)
    await page.waitForLoadState('networkidle')
    const vitals = await page.evaluate(() => (window as unknown as { vitals: Vitals }).vitals)
    test.info().annotations.push({ type: 'vitals', description: JSON.stringify(vitals) })
    expect.soft(vitals.largestPaint, 'largest paint (ms)').toBeLessThanOrEqual(LARGEST_PAINT_MS)
    expect.soft(vitals.shift, 'layout shift').toBeLessThanOrEqual(SHIFT)
    expect.soft(vitals.blocking, 'blocking time (ms)').toBeLessThanOrEqual(BLOCKING_MS)
    // the head a search engine reads
    expect(await page.title()).not.toBe('')
    await expect(page.locator('html')).toHaveAttribute('lang', /^[a-z]{2}/)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/)
  })
}
