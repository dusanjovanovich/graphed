import { expect, test, type Page } from '@playwright/test'

import { caption, expectAccessible, pickAlgorithm, timeline } from './helpers'

const position = (page: Page) => timeline(page).getByText(/^\d+ \/ \d+$/)
const node = (page: Page, id: string) => page.locator(`[data-node-id="${id}"]`)

let errors: string[] = []

test.beforeEach(async ({ page }) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('/graph/run/bfs')
  await expect(caption(page)).toContainText('Start at A')
})

test.afterEach(() => {
  expect(errors).toEqual([])
})

test('steps through BFS with the keyboard and has no accessibility violations', async ({
  page,
}) => {
  await expect(position(page)).toHaveText(/^1 \//)
  await expect(node(page, 'n1')).toHaveAttribute('data-look', 'frontier')
  await page.keyboard.press('ArrowRight')
  await expect(caption(page)).toContainText('Dequeue A')
  await expect(node(page, 'n1')).toHaveAttribute('data-look', 'current')
  await page.keyboard.press('End')
  await expect(caption(page)).toContainText('Visited every node (21)')
  await expect(timeline(page).getByRole('button', { name: 'Next step' })).toBeDisabled()

  await expectAccessible(page)
})

test('plays on its own and pauses', async ({ page }) => {
  await timeline(page).getByRole('button', { name: 'Play', exact: true }).click()
  await expect(position(page)).toHaveText(/^2 \//, { timeout: 3000 })
  await timeline(page).getByRole('button', { name: 'Pause' }).click()
  const paused = await position(page).textContent()
  await page.waitForTimeout(1500)
  await expect(position(page)).toHaveText(paused ?? '')
})

test('shows minor steps when detailed, and resets for another algorithm', async ({ page }) => {
  const majors = await position(page).textContent()
  await page.keyboard.press('.')
  await expect(position(page)).not.toHaveText(majors ?? '')
  await page.keyboard.press('ArrowRight')
  await pickAlgorithm(page, 'DFS', 'Depth-first search')
  await expect(page).toHaveURL(/\/run\/dfs$/)
  await expect(caption(page)).toContainText('Visit A')
  await page.goBack()
  await expect(caption(page)).toContainText('Start at A')
})
