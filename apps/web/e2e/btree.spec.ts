import { expect, test, type Page } from '@playwright/test'

import { pickAlgorithm } from './helpers'

const btreeCanvas = (page: Page) => page.getByRole('group', { name: 'B-tree canvas' })
const nodes = (page: Page) => btreeCanvas(page).locator('[data-node-id]')
const status = (page: Page) => page.getByRole('status', { name: 'Current step' })
const lastStep = (page: Page) =>
  page.getByRole('group', { name: 'Playback' }).getByRole('button', { name: 'Last step' })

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

test('grows a root split by typed keys, merges it back, and builds on a run', async ({ page }) => {
  await page.goto('/btree/build')
  await expect(nodes(page).first()).toBeVisible()
  // a new tree of order 3, from keys: one root holding both
  await page.keyboard.press('k')
  await page.getByRole('textbox', { name: 'Keys' }).fill('10 20')
  await page.getByRole('button', { name: 'Build', exact: true }).click()
  await expect(nodes(page)).toHaveCount(1)

  // a third key overflows the root: it splits, 20 going up into a new root
  await page.keyboard.press('n')
  const field = page.getByRole('textbox', { name: 'Insert a key' })
  await expect(field).toBeFocused()
  await field.fill('30')
  await field.press('Enter')
  await expect(nodes(page)).toHaveCount(3)
  await expect(btreeCanvas(page).getByRole('button', { name: /^Node 20/ })).toBeVisible()

  // the right leaf's keys deleted: it merges with its sibling, the root goes
  await btreeCanvas(page)
    .getByRole('button', { name: /^Node 30/ })
    .click()
  await page.keyboard.press('Delete')
  await expect(nodes(page)).toHaveCount(1)
  await expect(btreeCanvas(page).getByRole('button', { name: /^Node 10 · 20/ })).toBeVisible()

  // insert two keys in Run, then build on the tree it ended with
  await page.getByRole('navigation', { name: 'Views' }).getByRole('link', { name: 'Run' }).click()
  await pickAlgorithm(page, 'Insert', 'Insert into a B-tree')
  const keys = page.getByRole('textbox', { name: /Keys/ })
  await keys.fill('5 15')
  await keys.press('Enter')
  await lastStep(page).click()
  await expect(status(page)).toContainText('Inserted 2 of 2 keys')
  await page.getByRole('button', { name: 'Use this tree' }).click()
  await expect(page).toHaveURL(/\/btree\/build$/)
  await expect(btreeCanvas(page).getByRole('button', { name: /^Node 10/ })).toBeVisible()
  await expect(nodes(page)).toHaveCount(3)
})
