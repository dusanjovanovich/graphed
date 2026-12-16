import { expect, test } from '@playwright/test'

import { expectAccessible } from './helpers'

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

test('reads a note, in English and German, and tries the algorithm', async ({ page }) => {
  await page.goto('/graph/learn/dijkstra')
  await expect(page.getByText(/finds the cheapest path/)).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Watch out' })).toBeVisible()
  await expectAccessible(page, { phone: true })

  await page.getByRole('button', { name: /^Language/ }).click()
  await page.getByRole('menuitemradio', { name: 'Deutsch' }).click()
  await expect(page.getByText(/findet den günstigsten Weg/)).toBeVisible()

  await page.getByRole('button', { name: 'Am Graphen „Gewichtet“ ausprobieren' }).click()
  await expect(page).toHaveURL(/\/run\/dijkstra$/)
})

test('the code tab follows the step in Python', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the state pane is a sheet on phones')
  await page.goto('/graph/run/bfs')
  await page.getByRole('tab', { name: 'Code' }).click()
  await page.getByRole('radio', { name: 'Python' }).click()
  const listing = page.getByRole('list', { name: 'Python' })
  const current = listing.locator('[aria-current="step"]')
  await expect(current.first()).toContainText('visited = {start}')
  await page
    .getByRole('group', { name: 'Playback' })
    .getByRole('button', { name: 'Next step' })
    .click()
  await expect(current).toHaveCount(1)
  await expect(current).toContainText('u = queue.popleft()')
})

test('the code tab follows the step in C++', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the state pane is a sheet on phones')
  await page.goto('/graph/run/bfs')
  await page.getByRole('tab', { name: 'Code' }).click()
  await page.getByRole('radio', { name: 'C++' }).click()
  const listing = page.getByRole('list', { name: 'C++' })
  const current = listing.locator('[aria-current="step"]')
  await expect(current.first()).toContainText('visited{start}')
  await page
    .getByRole('group', { name: 'Playback' })
    .getByRole('button', { name: 'Next step' })
    .click()
  await expect(current).toHaveCount(1)
  await expect(current).toContainText('string u = queue.front();')
})

test.describe('a note that fails to load', () => {
  // the service worker would answer from its cache, past page.route
  test.use({ serviceWorkers: 'block' })

  test('says so, and loads it on Try again', async ({ page }) => {
    // the script that holds the DFS note fails (offline before it was cached)
    await page.route('**/assets/*.js', async (route) => {
      const response = await route.fetch()
      const body = await response.text()
      if (body.includes('follows one path as far as it can go')) await route.abort()
      else await route.fulfill({ response, body })
    })
    await page.goto('/graph/learn/dfs')
    await expect(page.getByText(/note couldn't be loaded/)).toBeVisible()

    await page.unroute('**/assets/*.js')
    await page.getByRole('button', { name: 'Try again' }).first().click()
    await expect(page.getByRole('heading', { level: 2, name: 'The idea' })).toBeVisible()
    await expect(page.getByText(/note couldn't be loaded/)).toHaveCount(0)
    // the browser logs the request this test failed on purpose
    errors = errors.filter((error) => !error.startsWith('Failed to load resource'))
  })
})
