import { expect, test } from '@playwright/test'

import { STRUCTURES } from '../build/site'
import { expectAccessible } from './helpers'

// Learn's C++ pages, on one structure: they're one component for all
// (build/cpp-notes.test.ts checks every structure's page and anchors).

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

const kind = 'tree'
const algorithms = STRUCTURES[kind] ?? []

test('reads a structure in C++ as a note, with code and exercises', async ({ page }) => {
  await page.goto(`/${kind}/learn/cpp`)
  await expect(page.getByRole('heading', { level: 1, name: /^Build .* in C\+\+$/ })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'The algorithms' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Your turn' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Where to go next' })).toBeVisible()
  expect(await page.locator('[data-slot=code-listing]').count()).toBeGreaterThan(1)
  for (const id of algorithms) {
    await expect(page.locator(`h3#${id}`)).toBeAttached()
    await expect(page.locator(`a[href="/${kind}/run/${id}"]`)).toHaveText('See it run')
  }
  await expectAccessible(page)
})

test('opens at an algorithm’s section from its note', async ({ page }) => {
  await page.goto('/tree/learn/avl-insert')
  await page.getByRole('link', { name: 'The full C++ implementation' }).click()
  await expect(page).toHaveURL(/\/tree\/learn\/cpp#avl-insert$/)
  const heading = page.getByRole('heading', { level: 3, name: 'Insert into an AVL tree' })
  await expect(heading).toBeInViewport()
  // only the view scrolled: the shell around it stays where it was
  await expect(page.getByRole('link', { name: 'Learn', exact: true })).toBeInViewport()
})

// the starter loads after the page, apart from its code; the copy still
// happens within the click (Safari refuses a write after an await)
test('copies the starter, its headers with their exercises left to do', async ({
  page,
  context,
  browserName,
}) => {
  if (browserName === 'chromium')
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/tree/learn/cpp')
  // the first of the page's two (by place: its name changes once it copied)
  const copy = page.locator('[data-slot=copy-button] button').first()
  await expect(copy).toHaveAccessibleName('Copy the starter')
  // once it has loaded
  await expect
    .poll(() => page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name)))
    .toContainEqual(expect.stringContaining('cpp-starter-tree'))
  await copy.click()
  await expect(copy).toHaveAttribute('data-status', 'copied')
  if (browserName === 'chromium') {
    const text = await page.evaluate(() => navigator.clipboard.readText())
    expect(text).toContain('// ---- starters/trees/')
    expect(text).toContain('TODO')
  }
})
