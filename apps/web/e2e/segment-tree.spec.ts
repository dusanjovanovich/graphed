import { expect, test, type Page } from '@playwright/test'

import { pickAlgorithm } from './helpers'

const values = (page: Page) => page.getByRole('list', { name: 'Values' })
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

test('types values, changes one, and queries a range', async ({ page }) => {
  await page.goto('/segment-tree/build')
  await expect(values(page).getByRole('listitem').first()).toBeVisible()
  await page.keyboard.press('k')
  await page.getByRole('textbox', { name: 'Values' }).fill('5 8 6 3 2 7')
  await page.getByRole('button', { name: 'Build', exact: true }).click()
  await expect(values(page).getByRole('listitem')).toHaveCount(6)

  await values(page).getByRole('button', { name: '3, index 3' }).dblclick()
  const field = page.getByRole('textbox', { name: 'Value' })
  await expect(field).toBeFocused()
  await field.fill('10')
  await field.press('Enter')
  await expect(values(page).getByRole('button', { name: '10, index 3' })).toBeVisible()

  await page.getByRole('navigation', { name: 'Views' }).getByRole('link', { name: 'Run' }).click()
  await pickAlgorithm(page, 'Query', 'Range query')
  const range = page.getByRole('textbox', { name: /Range/ })
  await range.fill('1-4')
  await range.press('Enter')
  await lastStep(page).click()
  await expect(status(page)).toContainText('The sum of 1–4 is 26')
})
