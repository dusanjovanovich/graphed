import { expect, test, type Page } from '@playwright/test'

import { canvas, expectAccessible, nodes } from './helpers'

const edges = (page: Page) => canvas(page).locator('[data-edge-id]')

let errors: string[] = []

test.beforeEach(async ({ page }) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('/graph/build')
  await expect(nodes(page)).toHaveCount(21)
})

// every flow must finish without a page error or console error
test.afterEach(() => {
  expect(errors).toEqual([])
})

test('starts with the Tree preset and no accessibility violations', async ({ page }) => {
  await expect(edges(page)).toHaveCount(20)
  await expectAccessible(page, { phone: true })
})

test('builds a graph with the keyboard and undoes it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard shortcuts are a desktop path')
  await page.keyboard.press('n')
  await expect(nodes(page)).toHaveCount(22)
  await page.keyboard.press('e')
  await nodes(page)
    .filter({ hasText: /^A\s*$/ })
    .first()
    .click()
  await nodes(page)
    .filter({ hasText: /^V\s*$/ })
    .first()
    .click()
  await expect(edges(page)).toHaveCount(21)
  await page.keyboard.press('Escape')
  await page.keyboard.press('ControlOrMeta+z')
  await page.keyboard.press('ControlOrMeta+z')
  await expect(nodes(page)).toHaveCount(21)
})

test('loads a preset and a random graph from the command bar', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the command bar scrolls on phones')
  await page.getByRole('button', { name: 'Presets' }).click()
  await page.getByRole('menuitem', { name: 'Cycle' }).first().click()
  await expect(nodes(page)).toHaveCount(18)
  await page.getByRole('button', { name: 'Random graph' }).click()
  await expect(nodes(page)).toHaveCount(24)
})

test('opens details in a sheet on phones', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only')
  await nodes(page).first().tap()
  await page.getByRole('button', { name: 'Details' }).tap()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('dialog').getByLabel('Label')).toBeVisible()
  // the phone-only dialog meets the same accessibility bar as the rest
  await expectAccessible(page, { include: '[role="dialog"]', phone: true })
})

test('starts dark on a first visit, whatever the system prefers', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('remembers the theme across reloads', async ({ page }) => {
  await page.getByRole('button', { name: /^Theme:/ }).click()
  await page.getByRole('menuitemradio', { name: 'Light' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  // the browser's own chrome follows the chosen theme (not the system's)
  const chrome = page.locator('meta[name="theme-color"]')
  await expect(chrome).toHaveAttribute('content', '#f5f4f9')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(chrome).toHaveAttribute('content', '#f5f4f9')
})

test('offers a way past the top bar and rail as the first Tab stop', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', 'Safari tabs to links only with Option-Tab')
  for (const path of ['/', '/graph/build']) {
    await page.goto(path)
    // the route's code has arrived
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('main')).toBeFocused()
  }
})

test('switches language in place and remembers it', async ({ page }) => {
  await page.getByRole('button', { name: /^Language:/ }).click()
  await page.getByRole('menuitemradio', { name: 'Deutsch' }).click()
  await expect(page.getByRole('button', { name: 'Knoten hinzufügen' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  // no reload: the graph is still there
  const german = page.getByRole('group', { name: 'Graph-Zeichenfläche' })
  await expect(german.locator('[data-node-id]')).toHaveCount(21)

  await page.reload()
  await expect(page.getByRole('button', { name: 'Knoten hinzufügen' })).toBeVisible()

  await page.getByRole('button', { name: /^Sprache:/ }).click()
  await page.getByRole('menuitemradio', { name: 'Српски (ћирилица)' }).click()
  await expect(page.getByRole('button', { name: 'Додај чвор' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'sr-Cyrl')
})

test('keeps working offline once loaded', async ({ page, context }) => {
  // the service worker installs on the first visit and takes control
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true)

  await context.setOffline(true)
  await page.reload()
  await expect(nodes(page)).toHaveCount(21)
  await expect(page.getByRole('button', { name: 'Add node' })).toBeVisible()
  await context.setOffline(false)
})

// A language switch remounts the app, so what each view held in React
// state (a note's scroll, the Run pane's tab, a half-typed key) has to be
// put back.
test('a language switch keeps each view as it was', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the desktop panes; phones hold the same state')
  const toGerman = async () => {
    await page
      .getByRole('button', { name: /^Language/ })
      .first()
      .click()
    await page.getByRole('menuitemradio', { name: 'Deutsch' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  }
  const progress = () =>
    page.evaluate(() => {
      const el = document.querySelector('main div.overflow-y-auto')
      return el ? el.scrollTop / (el.scrollHeight - el.clientHeight) : -1
    })

  // Learn, scrolled halfway
  await page.goto('/graph/learn/dijkstra')
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => {
    const el = document.querySelector('main div.overflow-y-auto')
    el?.scrollTo({ top: (el.scrollHeight - el.clientHeight) / 2 })
  })
  // the page is where it was asked to be once it has scrolled there, and
  // again once the German page has taken the kept place
  const halfway = () =>
    expect.poll(async () => Math.abs((await progress()) - 0.5)).toBeLessThan(0.05)
  await halfway()
  await toGerman()
  await halfway()

  // Run, on its Code tab
  await page.evaluate(() => localStorage.setItem('graphed:locale:v1', 'en'))
  await page.goto('/graph/run/dijkstra')
  await page.waitForLoadState('networkidle')
  await page.getByRole('tab', { name: 'Code' }).click()
  await toGerman()
  await expect(page.getByRole('tab', { name: 'Code', selected: true })).toBeVisible()

  // Build, with half a key typed
  await page.evaluate(() => localStorage.setItem('graphed:locale:v1', 'en'))
  await page.goto('/btree/build')
  await page.waitForLoadState('networkidle')
  await page.getByRole('textbox', { name: 'Insert a key' }).fill('42')
  await toGerman()
  await expect(page.getByRole('textbox', { name: 'Einen Schlüssel einfügen' })).toHaveValue('42')
})

test('a phone keeps the view from the structure sheet', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the sheet is the phone layout')
  await page.goto('/graph/run/dfs')
  const open = () =>
    page.getByRole('navigation', { name: 'Views' }).getByRole('button').first().click()
  await open()
  await page
    .getByRole('dialog', { name: 'Structures' })
    .getByRole('link', { name: 'Heap', exact: true })
    .click()
  await expect(page).toHaveURL(/\/heap\/run\/.+/)
  await open()
  await page
    .getByRole('dialog', { name: 'Structures' })
    .getByRole('link', { name: 'Graph', exact: true })
    .click()
  await expect(page).toHaveURL(/\/graph\/run\/dfs$/)
})
