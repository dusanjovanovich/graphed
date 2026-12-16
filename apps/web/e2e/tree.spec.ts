import { expect, test, type Page } from '@playwright/test'

const treeCanvas = (page: Page) => page.getByRole('group', { name: 'Tree canvas' })
const treeNodes = (page: Page) => treeCanvas(page).locator('[data-node-id]')

// Opens a structure's Build: from the rail, or (on a phone, where the rail
// isn't shown) from the bottom bar's structure sheet.
async function switchTo(page: Page, name: string) {
  const rail = page.getByRole('navigation', { name: 'Structures' })
  if (await rail.isVisible()) {
    await rail.getByRole('link', { name, exact: true }).click()
    return
  }
  await page.getByRole('navigation', { name: 'Views' }).getByRole('button').first().click()
  await page
    .getByRole('dialog', { name: 'Structures' })
    .getByRole('link', { name, exact: true })
    .click()
}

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

test('builds a tree in its slots, and each structure keeps its own work', async ({
  page,
  isMobile,
}) => {
  await page.goto('/tree/build')
  await expect(treeNodes(page)).toHaveCount(7)
  // a phone frames the root at a readable scale; Fit brings in the leaves
  if (isMobile) await page.getByRole('button', { name: 'Fit to view' }).click()
  // select 14 (a leaf), add a right child there and give it a key
  await treeCanvas(page)
    .getByRole('button', { name: /^Node 14\b/ })
    .click()
  await treeCanvas(page).getByRole('button', { name: 'Add a right child under 14' }).click()
  const key = page.getByRole('textbox', { name: /^Key of node/ })
  await key.fill('20')
  await key.press('Enter')
  await expect(treeNodes(page)).toHaveCount(8)
  await expect(treeCanvas(page).getByRole('button', { name: /^Node 20\b/ })).toBeVisible()

  // the graph keeps its own document; coming back finds the tree as left
  await switchTo(page, 'Graph')
  await expect(page.getByRole('group', { name: 'Graph canvas' })).toBeVisible()
  await switchTo(page, 'Tree')
  await expect(treeNodes(page)).toHaveCount(8)
})

test('runs a search-tree insert on the keys typed, then builds on the tree it made', async ({
  page,
}) => {
  await page.goto('/tree/run/bst-insert')
  const keys = page.getByRole('textbox', { name: /Keys/ })
  await keys.fill('5 13')
  await keys.press('Enter')
  await page
    .getByRole('group', { name: 'Playback' })
    .getByRole('button', { name: 'Last step' })
    .click()
  await expect(page.getByRole('status', { name: 'Current step' })).toContainText(
    'Inserted 2 of 2 keys',
  )
  await expect(treeNodes(page)).toHaveCount(9)
  await page.getByRole('button', { name: 'Use this tree' }).click()
  await expect(page).toHaveURL(/\/tree\/build$/)
  await expect(treeNodes(page)).toHaveCount(9)
})

test('rotates as an AVL insert grows the starter tree', async ({ page }) => {
  await page.goto('/tree/run/avl-insert')
  const keys = page.getByRole('textbox', { name: /Keys/ })
  await keys.fill('15 16 17')
  await keys.press('Enter')
  const status = page.getByRole('status', { name: 'Current step' })
  const next = page
    .getByRole('group', { name: 'Playback' })
    .getByRole('button', { name: 'Next step' })
  // step until the first rotation
  for (let i = 0; i < 40 && !/Rotate/.test((await status.textContent()) ?? ''); i++)
    await next.click()
  await expect(status).toContainText(/Rotate (left|right) at/)
})

test("keeps a red-black tree's colours from Run into Build, and through undo", async ({ page }) => {
  await page.goto('/tree/run/rb-insert')
  await page.getByRole('button', { name: 'Rebuild as a red-black tree' }).click()
  await page
    .getByRole('group', { name: 'Playback' })
    .getByRole('button', { name: 'Last step' })
    .click()
  await expect(page.getByRole('status', { name: 'Current step' })).toContainText('the rules hold')
  await page.getByRole('button', { name: 'Use this tree' }).click()
  await expect(page).toHaveURL(/\/tree\/build$/)
  await expect(treeCanvas(page).locator('[data-tone="red"]').first()).toBeVisible()
  await expect(
    treeCanvas(page)
      .getByRole('button', { name: /, black$/ })
      .first(),
  ).toBeVisible()
  // in the inspector (a sheet on phones)
  await expect(page.getByText('Yes: the colours follow the rules')).toBeAttached()
  // one undo brings back the tree from before the run, coloured too
  await page.keyboard.press('ControlOrMeta+z')
  await expect(treeCanvas(page).locator('[data-tone]')).not.toHaveCount(0)
})
