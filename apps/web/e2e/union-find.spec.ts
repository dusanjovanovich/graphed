import { expect, test, type Page } from '@playwright/test'

import { pickAlgorithm } from './helpers'

const ufCanvas = (page: Page) => page.getByRole('group', { name: 'Union-find canvas' })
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

test('joins two sets by hand, then runs a union and builds on it', async ({ page, isMobile }) => {
  await page.goto('/union-find/build')
  await expect(ufCanvas(page).locator('[data-node-id]').first()).toBeVisible()
  // K and L are alone in the starter forest: join them from the inspector
  await ufCanvas(page)
    .getByRole('button', { name: /^Element K/ })
    .click()
  // on a phone the inspector is a sheet, opened from the command bar
  if (isMobile) await page.getByRole('button', { name: 'Details' }).click()
  await page.getByRole('button', { name: "Join with L's set" }).click()
  await expect(page.getByText('K, L').filter({ visible: true })).toBeVisible()
  if (isMobile) await page.keyboard.press('Escape')
  await expect(ufCanvas(page).getByRole('button', { name: /^Element L/ })).toBeVisible()

  await page.getByRole('navigation', { name: 'Views' }).getByRole('link', { name: 'Run' }).click()
  await pickAlgorithm(page, 'Union', 'Union by rank')
  const pairs = page.getByRole('textbox', { name: /Pairs/ })
  await pairs.fill('A-K')
  await pairs.press('Enter')
  await lastStep(page).click()
  await expect(status(page)).toContainText('Joined 1 of 1 pair')
  await page.getByRole('button', { name: 'Use this forest' }).click()
  await expect(page).toHaveURL(/\/union-find\/build$/)
})
