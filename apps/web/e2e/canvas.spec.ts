import { expect, test, type Page } from '@playwright/test'

import { canvas, nodes } from './helpers'

const viewport = (page: Page) => canvas(page).locator('[data-viewport]')

let errors: string[] = []

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(isMobile, 'right-click and right-drag are mouse gestures')
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('/graph/build')
  await expect(nodes(page)).toHaveCount(21)
})

test.afterEach(() => {
  expect(errors).toEqual([])
})

test('pans with a right-drag, over nodes too, without opening a menu', async ({ page }) => {
  const before = await viewport(page).getAttribute('transform')
  const box = (await nodes(page).first().boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down({ button: 'right' })
  await page.mouse.move(box.x + 120, box.y + 80, { steps: 8 })
  await page.mouse.up({ button: 'right' })
  expect(await viewport(page).getAttribute('transform')).not.toBe(before)
  await expect(page.getByRole('menu')).toHaveCount(0)
})

test('deletes a node from its context menu, and undo brings it back', async ({ page }) => {
  await nodes(page)
    .filter({ hasText: /^B\s*$/ })
    .click({ button: 'right' })
  const menu = page.getByRole('menu', { name: 'Canvas menu' })
  await menu.getByRole('menuitem', { name: /Delete/ }).click()
  await expect(nodes(page)).toHaveCount(20)
  await page.keyboard.press('ControlOrMeta+z')
  await expect(nodes(page)).toHaveCount(21)
})

test('adds a node where empty canvas was right-clicked', async ({ page }) => {
  const box = (await canvas(page).boundingBox())!
  await page.mouse.click(box.x + 30, box.y + box.height - 30, { button: 'right' })
  await page.getByRole('menuitem', { name: /Add node here/ }).click()
  await expect(nodes(page)).toHaveCount(22)
})
