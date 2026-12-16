import { expect, test, type Page } from '@playwright/test'

import { canvasSettled, caption, expectAccessible, structurePages } from './helpers'

// Every structure's views work: its Build, Run and Learn open without a page
// or console error and read clean to axe, and the rail goes through every
// structure keeping the view. The flows themselves (sharing, files, editing)
// run on one structure in their own specs; every kind's link round trip is a
// unit test (features/share/codec.test.ts).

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

type Entry = (typeof structurePages)[number]
const views = ['build', 'run', 'learn'] as const
type View = (typeof views)[number]

const pathOf = (entry: Entry, view: View) =>
  view === 'build' ? entry.build : view === 'run' ? entry.run : entry.learn

// what shows once a view has opened
const opened = (page: Page, entry: Entry, view: View) =>
  view === 'build'
    ? page.getByRole('group', { name: entry.canvas })
    : view === 'run'
      ? caption(page)
      : page.locator('h1')

const failed = (page: Page) =>
  page.getByRole('heading', { name: /Something went wrong|Couldn't load this part/ })

for (const entry of structurePages) {
  test(`${entry.kind}: Build, Run and Learn open and read clean`, async ({ page }) => {
    for (const view of views) {
      await page.goto(pathOf(entry, view))
      await expect(opened(page, entry, view)).toBeVisible()
      await expectAccessible(page)
    }
    await expect(failed(page)).toHaveCount(0)
  })
}

// the rail keeps the view, and coming back to a structure returns to the
// algorithm or note it last showed
for (const view of views) {
  test(`the rail goes through every structure in ${view} and back`, async ({ page }) => {
    const first = structurePages[0]
    const rest = structurePages.slice(1)
    await page.goto(pathOf(first, view))
    await expect(opened(page, first, view)).toBeVisible()
    const start = page.url()
    const rail = page.getByRole('navigation', { name: 'Structures' })
    for (const entry of [...rest, first]) {
      await rail.getByRole('link', { name: entry.rail, exact: true }).click()
      await expect(page).toHaveURL(new RegExp(`/${entry.kind}/${view}`))
      await expect(opened(page, entry, view)).toBeVisible()
      await expect(failed(page)).toHaveCount(0)
    }
    expect(page.url()).toBe(start)
  })
}

// a run that grows its tree: the hand-set zoom holds through every step
test('a hand-set zoom survives stepping', async ({ page }) => {
  await page.goto('/tree/run/bst-insert')
  await expect(caption(page)).toBeVisible()
  const viewport = page.getByRole('group', { name: 'Tree canvas' }).locator('[data-viewport]')
  const before = await viewport.getAttribute('transform')
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await expect.poll(() => viewport.getAttribute('transform')).not.toBe(before)
  // the zoom glides in: wait until it holds
  await canvasSettled(page)
  const zoomed = await viewport.getAttribute('transform')
  await page.keyboard.press('End')
  await expect(
    page.getByRole('group', { name: 'Playback' }).getByRole('button', { name: 'Next step' }),
  ).toBeDisabled()
  await canvasSettled(page)
  expect(await viewport.getAttribute('transform')).toBe(zoomed)
})
