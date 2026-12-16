import { expect, test, type Page } from '@playwright/test'

// The app by keys alone, checking where focus is after each step: arriving
// on a page, closing what was opened, and reaching the end of a run must
// never leave focus on the page itself.

const focused = (page: Page) => page.locator(':focus')

async function tabTo(page: Page, name: string | RegExp, role: 'link' | 'button' = 'link') {
  const target = page.getByRole(role, { name }).first()
  for (let presses = 0; presses < 40; presses++) {
    await page.keyboard.press('Tab')
    if (await target.evaluate((el) => el === document.activeElement)) return
  }
  throw new Error(`Tab never reached ${String(name)}`)
}

test('the keyboard alone goes from the landing page through a run, and focus is never lost', async ({
  page,
}) => {
  await page.goto('/')
  await tabTo(page, 'Open the app')
  await page.keyboard.press('Enter')
  // arriving: the new page's heading has focus, so Tab starts there
  await expect(page).toHaveURL(/\/graph\/build$/)
  await expect(focused(page)).toHaveRole('heading')

  // the whole graph is one Tab stop: from the bar's last button, one Tab
  // is on a node and the next is past all twenty-one
  await tabTo(page, 'Show or hide the side pane', 'button')
  await page.keyboard.press('Tab')
  await expect(focused(page)).toHaveAttribute('data-node-id')
  await page.keyboard.press('ArrowRight')
  await expect(focused(page)).toHaveAttribute('data-node-id')
  await page.keyboard.press('Tab')
  await expect(focused(page)).not.toHaveAttribute('data-node-id')
  await page.keyboard.press('Shift+Tab')

  // a dialog gives focus back to what opened it
  await page.getByRole('button', { name: 'Import' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Import' })).toBeFocused()

  // a view's tab keeps focus, as a tab does
  await page.keyboard.press('Shift+Tab')
  await page.getByRole('link', { name: 'Run', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/graph\/run\/bfs$/)
  await expect(page.getByRole('link', { name: 'Run', exact: true })).toBeFocused()

  // stepping to the end keeps focus on the button that got there
  await tabTo(page, /^Last step/, 'button')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: /^Last step/ })).toBeFocused()

  // the shortcuts sheet and the palette, opened by a key, give focus back
  await page.keyboard.press('?')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /^Last step/ })).toBeFocused()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /^Last step/ })).toBeFocused()

  // a palette entry that goes somewhere leaves focus somewhere too: on the
  // new page's heading, or on what opened the palette when that is still there
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type('dijkstra')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/graph\/run\/dijkstra$/)
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(focused(page)).toHaveCount(1)
})
