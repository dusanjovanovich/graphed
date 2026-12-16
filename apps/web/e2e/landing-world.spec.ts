import { expect, test, type Page } from '@playwright/test'

// The landing world on wide screens: it opens on the whole walk drawn small,
// dives in on the first scroll and comes back with Escape. Where things sit
// is unit-tested on the layout (src/features/landing/world.test.ts).

test.skip(({ isMobile }) => isMobile, 'the world is for wide screens')

const disc = (page: Page, id: string) => page.locator(`[data-node="${id}"]`)
const stage = (page: Page) => page.evaluate(() => window.innerHeight - 48)
const scrollToStop = async (page: Page, stop: number) => {
  const height = await stage(page)
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), stop * height)
}
// an element's opacity as painted
const opacity = (page: Page, selector: string) =>
  page.locator(selector).evaluate((element) => Number(getComputedStyle(element).opacity))

test('opens on the whole walk, dives in on the first scroll, and comes back with Escape', async ({
  page,
}) => {
  await page.goto('/')
  const here = page.locator('[data-dive="overview"]').getByText('you are here')
  await expect(here).toBeVisible()
  const hint = page.locator('#you').getByText('Scroll to walk')
  await expect(hint).toBeVisible()
  await expect.poll(() => opacity(page, '[data-dive="hero"]')).toBe(1)
  await scrollToStop(page, 1)
  await expect(disc(page, 'build')).toHaveAttribute('data-state', 'current')
  await expect.poll(() => opacity(page, '[data-dive="overview"]')).toBe(0)
  await expect.poll(() => opacity(page, '#build')).toBe(1)
  await expect(
    page.getByRole('heading', { name: 'Your graph, not a canned example.' }),
  ).toBeInViewport()
  // back to the whole page: the headline again, the hint gone for good
  await page.keyboard.press('Escape')
  await expect.poll(() => opacity(page, '[data-dive="hero"]')).toBe(1)
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport()
  await expect.poll(() => hint.evaluate((p) => Number(getComputedStyle(p).opacity))).toBe(0)
})
