import { expect, test, type Page } from '@playwright/test'

const huffmanCanvas = (page: Page) => page.getByRole('group', { name: 'Huffman canvas' })
const nodes = (page: Page) => huffmanCanvas(page).locator('[data-node-id]')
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

test('types a text, sees its letters, and builds its code', async ({ page }) => {
  await page.goto('/huffman/build')
  await expect(nodes(page).first()).toBeVisible()
  await page.keyboard.press('n')
  const field = page.getByRole('textbox', { name: 'Text' })
  await expect(field).toBeFocused()
  await field.fill('abracadabra')
  await field.press('Enter')
  // a, b, r, c, d
  await expect(nodes(page)).toHaveCount(5)

  await page.getByRole('navigation', { name: 'Views' }).getByRole('link', { name: 'Run' }).click()
  await lastStep(page).click()
  await expect(status(page)).toContainText('23 bits instead of 88')
  // the whole tree: five leaves and four merged nodes
  await expect(huffmanCanvas(page).locator('[data-node-id]')).toHaveCount(9)
})
