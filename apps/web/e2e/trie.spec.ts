import { expect, test, type Page } from '@playwright/test'

import { pickAlgorithm } from './helpers'

const trieCanvas = (page: Page) => page.getByRole('group', { name: 'Trie canvas' })
const nodes = (page: Page) => trieCanvas(page).locator('[data-node-id]')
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

test('builds a trie from words, adds and removes one, and lists a prefix', async ({ page }) => {
  await page.goto('/trie/build')
  await expect(nodes(page).first()).toBeVisible()
  await page.keyboard.press('k')
  await page.getByRole('textbox', { name: 'Words' }).fill('to tea')
  await page.getByRole('button', { name: 'Build', exact: true }).click()
  // the root, t, to, te, tea
  await expect(nodes(page)).toHaveCount(5)

  // ten shares "te": one node more
  await page.keyboard.press('n')
  const field = page.getByRole('textbox', { name: 'Add a word' })
  await expect(field).toBeFocused()
  await field.fill('ten')
  await field.press('Enter')
  await expect(nodes(page)).toHaveCount(6)

  // removing "to" takes its own node
  await trieCanvas(page)
    .getByRole('button', { name: /^Node to, a word/ })
    .click()
  await page.keyboard.press('Delete')
  await expect(nodes(page)).toHaveCount(5)

  await page.getByRole('navigation', { name: 'Views' }).getByRole('link', { name: 'Run' }).click()
  await pickAlgorithm(page, 'Prefix', 'List words by prefix')
  const prefix = page.getByRole('textbox', { name: /Prefix/ })
  await prefix.fill('te')
  await prefix.press('Enter')
  await lastStep(page).click()
  await expect(status(page)).toContainText('2 words start with "te"')
})
