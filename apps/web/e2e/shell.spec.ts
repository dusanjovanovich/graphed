import { expect, test } from '@playwright/test'

import { canvasSettled, expectAccessible } from './helpers'

// The shell's tools: search, the keyboard reference, the pane. Desktop
// only: phones have no keyboard and show the pane as a sheet.
test.beforeEach(async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard and pane tools are for wide screens')
  await page.goto('/graph/build')
  await expect(page.locator('[data-node-id]')).toHaveCount(21)
})

test('finds an algorithm with the command palette and runs it', async ({ page }) => {
  await page.getByRole('button', { name: 'Search' }).click()
  const dialog = page.getByRole('dialog', { name: 'Command palette' })
  await expect(dialog).toBeVisible()
  await expectAccessible(page, { include: '[role=dialog]' })
  await page.keyboard.type('kruskal')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/graph\/run\/kruskal$/)
  await expect(dialog).toBeHidden()
})

test('lists every key with ?, and closes with Escape', async ({ page }) => {
  await page.keyboard.press('?')
  const sheet = page.getByRole('dialog', { name: 'Keyboard shortcuts' })
  await expect(sheet).toContainText('Add node')
  await expect(sheet).toContainText('Play or pause')
  await expectAccessible(page, { include: '[role=dialog]' })
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
})

test('resizes the side pane and remembers its width', async ({ page }) => {
  const edge = page.getByRole('separator', { name: 'Pane width' })
  const box = (await edge.boundingBox())!
  const x = box.x + box.width / 2
  await page.mouse.move(x, box.y + 200)
  await page.mouse.down()
  // 100px to the left makes the pane on the right 100px wider
  await page.mouse.move(x - 100, box.y + 200, { steps: 5 })
  await page.mouse.up()
  await expect(edge).toHaveAttribute('aria-valuenow', '484')
  await page.reload()
  await expect(page.getByRole('separator', { name: 'Pane width' })).toHaveAttribute(
    'aria-valuenow',
    '484',
  )
  // \\ hides the pane, and again shows it
  await page.keyboard.press('\\')
  await expect(page.getByRole('separator', { name: 'Pane width' })).toBeHidden()
})

test('keeps Build as it was after a visit to Run', async ({ page }) => {
  const viewport = page.getByRole('group', { name: 'Graph canvas' }).locator('[data-viewport]')
  await page.keyboard.press('+')
  await page.keyboard.press('+')
  await canvasSettled(page)
  const zoomed = await viewport.getAttribute('transform')
  await page.getByRole('link', { name: 'Run' }).click()
  await page.getByRole('status', { name: 'Current step' }).waitFor()
  await page.getByRole('link', { name: 'Build' }).click()
  // Build is the view again (its canvas kept its transform while hidden,
  // so the transform alone doesn't say it's shown yet)
  await expect(page.getByRole('link', { name: 'Build' })).toHaveAttribute('aria-current', 'page')
  await expect(viewport).toBeVisible()
  await expect(viewport).toHaveAttribute('transform', zoomed!)
  // the editor still works after being hidden (once it has reconnected,
  // in the frames after it shows)
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  )
  await page.keyboard.press('n')
  await expect(
    page.getByRole('group', { name: 'Graph canvas' }).locator('[data-node-id]'),
  ).toHaveCount(22)
})
