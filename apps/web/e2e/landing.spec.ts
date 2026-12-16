import { expect, test, type Page } from '@playwright/test'

import { expectAccessible } from './helpers'

let errors: string[] = []

test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
})

test.afterEach(() => {
  expect(errors).toEqual([])
})

// the disc of a node, which carries its state like the canvas
const disc = (page: Page, id: string) => page.locator(`[data-node="${id}"]`)

test('shows the landing page with no accessibility violations, and opens the app', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Graphed: step through algorithms/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('on what you build')
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  await expectAccessible(page, { phone: true })
  await page
    .getByRole('main')
    .getByRole('link', { name: /Open the app/ })
    .first()
    .click()
  await expect(page).toHaveURL(/\/graph\/build$/)
  await expect(page).toHaveTitle(/Build a graph/)
})

test('walks the page as a graph as it is scrolled, and back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the camera travels on wide screens')
  await page.goto('/')
  await expect(disc(page, 'you')).toHaveAttribute('data-state', 'current')
  await expect(disc(page, 'build')).toHaveAttribute('data-state', 'frontier')
  // one screen of scrolling per node: the seventh screen is Run
  const screen = await page.evaluate(() => window.innerHeight - 48)
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), screen * 6)
  await expect(disc(page, 'run')).toHaveAttribute('data-state', 'current')
  await expect(disc(page, 'sets')).toHaveAttribute('data-state', 'done')
  await expect(page.locator('header')).toContainText('Step 7 of 12')
  // the walked edges are drawn, the rest not yet
  const drawn = (edge: string) =>
    page
      .locator(`[data-edge="${edge}"]`)
      .evaluate((line) => Number.parseFloat(getComputedStyle(line).strokeDashoffset))
  expect(await drawn('you-build')).toBe(0)
  await expect.poll(() => drawn('keys-run')).toBe(0)
  expect(await drawn('next-open')).toBe(1)
  // and back up, the walk runs backwards
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect(disc(page, 'you')).toHaveAttribute('data-state', 'current')
  // ← and → go node to node
  await page.keyboard.press('ArrowRight')
  await expect(disc(page, 'build')).toHaveAttribute('data-state', 'current')
  await page.keyboard.press('ArrowLeft')
  await expect(disc(page, 'you')).toHaveAttribute('data-state', 'current')
})

test('opens on the node a link names, and keeps it across a resize', async ({ page, isMobile }) => {
  await page.goto('/#learn')
  await expect(page.getByRole('heading', { name: 'Then read why it works.' })).toBeInViewport()
  test.skip(isMobile, 'the resize is between wide screens')
  await expect(disc(page, 'learn')).toHaveAttribute('data-state', 'current')
  await page.setViewportSize({ width: 1600, height: 1000 })
  await expect(disc(page, 'learn')).toHaveAttribute('data-state', 'current')
  await expect(page.getByRole('heading', { name: 'Then read why it works.' })).toBeInViewport()
})

test('ends in a footer that maps the app', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // to the end of the walk, and past it
  await page.keyboard.press('End')
  const structures = page.getByRole('navigation', { name: 'Structures' })
  await expect(structures).toBeInViewport()
  await expect(structures.getByRole('link')).toHaveCount(8)
  await expect(page.getByRole('navigation', { name: 'Views' }).getByRole('link')).toHaveCount(3)
  await structures.getByRole('link', { name: 'Segment tree' }).click()
  await expect(page).toHaveURL(/\/segment-tree\/build$/)
})

test('says so when the app can’t start', async ({ browser }) => {
  const page = await browser.newPage()
  await page.route('**/*.js', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText(
    'Still loading. If nothing happens, reload the page.',
  )
  await page.close()
})
