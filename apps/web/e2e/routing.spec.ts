import { expect, test, type Page } from '@playwright/test'

import { nodes, pickAlgorithm } from './helpers'

const rail = (page: Page) => page.getByRole('navigation', { name: 'Views' })
// the chosen algorithm, as the picker shows it
const algorithm = (page: Page, name: string) =>
  page.getByRole('button', { name: `Algorithm: ${name}` })

test('opens a deep link to an algorithm', async ({ page }) => {
  await page.goto('/graph/run/dfs')
  await expect(algorithm(page, 'DFS')).toBeVisible()
  await expect(rail(page).getByRole('link', { name: 'Run' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(nodes(page)).toHaveCount(21)
})

// a page's own HTML is served at its address as the app links to it (no
// trailing slash), with its own head, before any script runs
test('serves each page at its own address with its own head', async ({ request }) => {
  const response = await request.get('/graph/learn/dijkstra', { maxRedirects: 0 })
  expect(response.status()).toBe(200)
  const html = await response.text()
  expect(html).toMatch(/<link rel="canonical" href="[^"]*\/graph\/learn\/dijkstra">/)
  expect(html).toContain("Dijkstra's shortest paths")
})

test('moves between views with the rail and the browser history', async ({ page }) => {
  await page.goto('/graph')
  await expect(page).toHaveURL(/\/build$/)
  await rail(page).getByRole('link', { name: 'Run' }).click()
  await expect(page).toHaveURL(/\/run\/bfs$/)
  await pickAlgorithm(page, 'DFS', 'Depth-first search')
  await expect(page).toHaveURL(/\/run\/dfs$/)

  await page.goBack()
  await expect(algorithm(page, 'BFS')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/build$/)
  await expect(page.getByRole('button', { name: 'Add node' })).toBeVisible()
  await page.goForward()
  await expect(algorithm(page, 'BFS')).toBeVisible()
})

test('shows not found inside the shell for an unknown path', async ({ page }) => {
  await page.goto('/nowhere')
  await expect(page.getByText('Page not found')).toBeVisible()
  await page.getByRole('link', { name: 'Go to Build' }).click()
  await expect(page).toHaveURL(/\/build$/)
})

test('reloads a Run link offline', async ({ page, context }) => {
  await page.goto('/graph/run/bfs')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(algorithm(page, 'BFS')).toBeVisible()
  await context.setOffline(false)
})

test.describe('a view whose code fails to load', () => {
  // the service worker would answer from its cache, past page.route
  test.use({ serviceWorkers: 'block' })

  test('shows the error and recovers on "Try again"', async ({ page }) => {
    await page.goto('/graph/build')
    await expect(nodes(page)).toHaveCount(21)
    // everything Build needs is loaded; any new script is the Run view's
    await page.route('**/assets/*.js', (route) => route.abort())
    await rail(page).getByRole('link', { name: 'Run' }).click()
    await expect(page.getByText("Couldn't load this part")).toBeVisible()
    await expect(rail(page)).toBeVisible()

    await page.unroute('**/assets/*.js')
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(algorithm(page, 'BFS')).toBeVisible()
  })
})

test('shows the tree editor under a mixed-case structure address', async ({ page }) => {
  await page.goto('/Tree/build')
  await expect(page.getByRole('button', { name: 'Add left child' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add node' })).toHaveCount(0)
})
