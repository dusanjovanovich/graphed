import { readFile } from 'node:fs/promises'

import { expect, test, type Page } from '@playwright/test'

import { canvasSettled, caption, expectAccessible, pickAlgorithm } from './helpers'

const nodeLabels = (page: Page) =>
  page.getByRole('group', { name: 'Graph canvas' }).locator('[data-node-id]')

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

async function shareMenu(page: Page) {
  await page.getByRole('button', { name: 'Share' }).click()
  return page.getByRole('menu')
}

test('a copied link opens the same graph at the same step', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/graph/build')
  await page.getByRole('button', { name: 'Presets' }).click()
  await page.getByRole('menuitem', { name: 'Weighted', exact: true }).last().click()
  // in the app, not page.goto: a reload would start from the default graph
  await page.getByRole('link', { name: 'Run' }).click()
  await pickAlgorithm(page, 'Dijkstra', "Dijkstra's shortest paths")
  await page
    .getByRole('group', { name: 'Playback' })
    .getByRole('button', { name: 'Last step' })
    .click()
  const last = await caption(page).textContent()

  const menu = await shareMenu(page)
  await menu.getByRole('menuitem', { name: 'Copy link' }).click()
  await expect(page.getByText('Link copied')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toMatch(/\/run\/dijkstra#v2\.[\w-]+$/)

  const other = await context.newPage()
  await other.goto(link)
  await expect(caption(other)).toHaveText(last ?? '')
  await expect(nodeLabels(other)).toHaveCount(6)
  await expect(other).toHaveURL(/\/run\/dijkstra$/)
})

test('a damaged link changes nothing and says why', async ({ page }) => {
  await page.goto('/graph/build#v2.not-a-link')
  const alert = page.getByRole('alert')
  await expect(alert).toContainText('This link is damaged')
  await expect(page).toHaveURL(/\/build$/)
  await expectAccessible(page)
  await alert.getByRole('button', { name: 'Dismiss' }).click()
  await expect(alert).toBeHidden()
})

test('imports an edge list, exports JSON and SVG, and reimports the JSON', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'the command bar scrolls on phones; import is covered on desktop')
  await page.goto('/graph/build')
  await page.getByRole('button', { name: 'Import' }).click()
  const dialog = page.getByRole('dialog', { name: 'Import a graph' })
  await dialog.getByRole('textbox', { name: 'Graph' }).fill('Ana -> Bo 3\nBo -> Cy\nDee')
  await expect(dialog.getByText('4 nodes, 2 edges · Directed · Weighted')).toBeVisible()
  await expectAccessible(page, { include: '[role="dialog"]' })
  await dialog.getByRole('button', { name: 'Import' }).click()
  await expect(dialog).toBeHidden()
  await expect(nodeLabels(page)).toHaveCount(4)

  const jsonMenu = await shareMenu(page)
  const [json] = await Promise.all([
    page.waitForEvent('download'),
    jsonMenu.getByRole('menuitem', { name: 'Download JSON' }).click(),
  ])
  expect(json.suggestedFilename()).toMatch(/^graphed-\d{4}-\d\d-\d\d\.json$/)
  const file = await json.path()

  const svgMenu = await shareMenu(page)
  const [svg] = await Promise.all([
    page.waitForEvent('download'),
    svgMenu.getByRole('menuitem', { name: 'Download SVG image' }).click(),
  ])
  const picture = await readFile(await svg.path(), 'utf8')
  expect(picture).toMatch(/^<\?xml/)
  expect(picture).toContain('>Ana<')
  expect(picture).not.toMatch(/class=|oklch/)

  // load another graph, then the file brings this one back
  await page.getByRole('button', { name: 'Presets' }).click()
  await page.getByRole('menuitem', { name: 'Tree', exact: true }).first().click()
  await page.getByRole('button', { name: 'Import' }).click()
  await dialog.locator('input[type="file"]').setInputFiles(file)
  await expect(dialog.getByText('4 nodes, 2 edges · Directed · Weighted')).toBeVisible()
  await dialog.getByRole('button', { name: 'Import' }).click()
  await expect(page.locator('[data-node-id="n1"]')).toContainText('Ana')
})

// What a tab built survives a reload: kept in the tab's own storage, which
// closing the tab forgets.
test('a reload keeps the graph, where its nodes were and the step of the run', async ({ page }) => {
  await page.goto('/graph/build')
  await expect(nodeLabels(page)).toHaveCount(21)
  await page.getByRole('button', { name: 'Add node' }).click()
  await expect(nodeLabels(page)).toHaveCount(22)
  await page.getByRole('link', { name: 'Run', exact: true }).click()
  await expect(caption(page)).toBeVisible()
  const next = page
    .getByRole('group', { name: 'Playback' })
    .getByRole('button', { name: 'Next step' })
  for (let step = 0; step < 4; step++) await next.click()
  await expect(page.getByRole('group', { name: 'Playback' })).toContainText('5 / ')
  // how two nodes lie to each other (a saved layout keeps its shape, not
  // where on the plane it sat)
  const where = () =>
    page.evaluate(() => {
      // the view on screen: a kept view's canvas is in the page too
      const shown = [...document.querySelectorAll('[data-node-id]')].filter((node) =>
        node.checkVisibility(),
      )
      const at = (index: number) =>
        /translate\(([-\d.]+) ([-\d.]+)\)/
          .exec(shown[index]?.getAttribute('transform') ?? '')
          ?.slice(1)
          .map(Number) ?? [0, 0]
      const [a, b] = [at(0), at(5)]
      return [Math.round((b[0] ?? 0) - (a[0] ?? 0)), Math.round((b[1] ?? 0) - (a[1] ?? 0))]
    })
  await canvasSettled(page)
  const before = await where()
  // the code that saves loads once the page is idle
  await expect
    .poll(() =>
      page.evaluate(() =>
        performance.getEntriesByType('resource').some((entry) => /session/.test(entry.name)),
      ),
    )
    .toBe(true)

  await page.reload()
  await expect(page.locator('[data-node-id]:visible')).toHaveCount(22)
  await expect(page.getByRole('group', { name: 'Playback' })).toContainText('5 / ')
  await canvasSettled(page)
  // positions are kept as whole numbers
  const after = await where()
  expect(Math.abs((after[0] ?? 0) - (before[0] ?? 0))).toBeLessThan(2)
  expect(Math.abs((after[1] ?? 0) - (before[1] ?? 0))).toBeLessThan(2)
})
