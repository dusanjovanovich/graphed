import { expect, test, type Page } from '@playwright/test'

import { canvas, caption, expectAccessible, pickAlgorithm } from './helpers'

const weights = (page: Page) => canvas(page).locator('[data-edge-weight]')
const toEnd = (page: Page) =>
  page.getByRole('group', { name: 'Playback' }).getByRole('button', { name: 'Last step' }).click()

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

async function loadPreset(page: Page, name: string) {
  await page.goto('/graph/build')
  await page.getByRole('button', { name: 'Presets' }).click()
  // the small version (listed second): its results are worked out by hand
  await page.getByRole('menuitem', { name, exact: true }).last().click()
}

const toRun = async (page: Page) => {
  await page.getByRole('link', { name: 'Run' }).click()
  await expect(caption(page)).toBeVisible()
}

test('edits a weight in place and runs Dijkstra on it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the command bar scrolls on phones')
  await loadPreset(page, 'Weighted')
  await expect(weights(page)).toHaveCount(7)
  await canvas(page).locator('[data-edge-id="e4"] [data-edge-weight]').dblclick()
  const field = page.getByRole('textbox', { name: 'Weight of B–D' })
  await field.fill('5')
  await field.press('Enter')
  await expect(canvas(page).locator('[data-edge-id="e4"] [data-edge-weight]')).toHaveText('5')

  await toRun(page)
  await pickAlgorithm(page, 'Dijkstra', "Dijkstra's shortest paths")
  await expect(page).toHaveURL(/\/run\/dijkstra$/)
  await toEnd(page)
  await expect(caption(page)).toContainText('Shortest distances to every node (6) found')
  // B–D now costs 5, so D is 9 either way and F 20
  await expect(canvas(page).locator('[data-badge-for="n4"]')).toHaveText('9')

  await expectAccessible(page)
})

test('sorts topologically and names a cycle', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the command bar scrolls on phones')
  await loadPreset(page, 'Weighted, directed')
  await toRun(page)
  await pickAlgorithm(page, 'Topo sort', 'Topological sort (Kahn)')
  await toEnd(page)
  await expect(caption(page)).toContainText('No topological order: 5 of 6 nodes')
})

test('merges sets in Kruskal', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the command bar scrolls on phones')
  await loadPreset(page, 'Weighted')
  await toRun(page)
  await pickAlgorithm(page, 'Kruskal', "Kruskal's minimum spanning tree")
  await expect(page.getByRole('list', { name: 'Sets' }).first()).toBeVisible()
  await toEnd(page)
  await expect(caption(page)).toContainText('total weight 24')
})

test('picks an algorithm from the menu and explains why it cannot run', async ({ page }) => {
  await page.goto('/graph/run/bfs')
  await pickAlgorithm(page, 'Dijkstra', "Dijkstra's shortest paths")
  await expect(page).toHaveURL(/\/run\/dijkstra$/)
  await expect(page.getByText('Every edge needs a weight')).toBeVisible()

  // focus returns to the menu button, which opens its tooltip: a transient
  // overlay outside the landmarks, so it is left out of the check
  await expectAccessible(page, { exclude: '[data-radix-popper-content-wrapper]' })
})
