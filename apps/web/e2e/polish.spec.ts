import { expect, test, type Page } from '@playwright/test'

import { canvasSettled, openInLanguage, structurePages } from './helpers'
import { pastTheEdge, shifts, watchShifts } from './polish'

// How the app looks and holds still. Tagged @polish: left out of a merge's
// run, part of a release's (verify:full).

const views = structurePages.flatMap(({ build, run, learn }) => [build, run, learn])

// Most of these walk every page, about 25 of them: half a minute on a fast
// machine, more on a shared runner, so they get two minutes rather than 30 s.
test.describe.configure({ timeout: 120_000 })

async function opened(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator('#main h1').first()).toBeAttached()
  // Build and Run have a canvas to wait for; the landing and a note don't
  if (/\/(build|run\/)/.test(path)) await canvasSettled(page)
}

// a finger, not a mouse: touch targets grow under a coarse pointer, and
// only a touch screen shows what they push past the edge
for (const { name, size, locale } of [
  { name: 'a phone', size: { width: 360, height: 740 }, locale: 'en' },
  { name: 'a phone in German', size: { width: 360, height: 740 }, locale: 'de' },
  { name: 'a tablet', size: { width: 820, height: 1180 }, locale: 'en' },
]) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport: size, hasTouch: true, isMobile: true })

    test(`no page is wider than the screen @polish`, async ({ page }) => {
      await openInLanguage(page, locale)
      for (const path of ['/', ...views]) {
        await opened(page, path)
        expect(await pastTheEdge(page), path).toEqual([])
      }
    })
  })
}

test('nothing moves once a view is shown @polish', async ({ page }) => {
  await watchShifts(page)
  for (const path of views) {
    await opened(page, path)
    const { total, moved } = await shifts(page)
    expect(total, `${path}: ${moved.join(', ')}`).toBeLessThan(0.01)
  }
})

test('in a graph run every badge sits on its node @polish', async ({ page }) => {
  await page.goto('/graph/run/bfs')
  await canvasSettled(page)
  for (let step = 0; step < 12; step++) await page.keyboard.press('ArrowRight')
  await canvasSettled(page)
  const places = await page.evaluate(() =>
    [...document.querySelectorAll('[data-badge-for]')].map((badge) => ({
      badge: badge.getAttribute('transform'),
      node: document
        .querySelector(`[data-node-id="${badge.getAttribute('data-badge-for')}"]`)
        ?.getAttribute('transform'),
    })),
  )
  expect(places.length).toBeGreaterThan(3)
  for (const place of places) expect(place.badge).toBe(place.node)
})
