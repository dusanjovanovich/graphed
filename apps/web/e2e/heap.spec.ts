import { expect, test, type Page } from '@playwright/test'

const heapCanvas = (page: Page) => page.getByRole('group', { name: 'Heap canvas' })
const array = (page: Page) => page.getByRole('list', { name: 'Array' })
const status = (page: Page) => page.getByRole('status', { name: 'Current step' })
const lastStep = (page: Page) =>
  page.getByRole('group', { name: 'Playback' }).getByRole('button', { name: 'Last step' })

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

test('types an array, heapifies it, inserts into it and builds on the result', async ({ page }) => {
  await page.goto('/heap/build')
  await expect(heapCanvas(page).locator('[data-node-id]')).toHaveCount(20)
  // a new array, as typed: out of heap order
  await page.keyboard.press('k')
  await page.getByRole('textbox', { name: 'Keys' }).fill('6 2 9 1 7')
  await page.getByRole('button', { name: 'Use these keys' }).click()
  await expect(array(page).getByRole('listitem')).toHaveCount(5)
  await expect(page.getByText(/parents? comes? after/)).toBeVisible()
  await page.keyboard.press('h')
  await expect(page.getByText(/parents? comes? after/)).toHaveCount(0)
  await expect(array(page).getByRole('listitem').first()).toContainText('1, index 0')

  // insert 0 in Run (the heap's first algorithm): it rises to the root
  await page.getByRole('navigation', { name: 'Views' }).getByRole('link', { name: 'Run' }).click()
  await expect(page).toHaveURL(/\/heap\/run\/heap-insert$/)
  const keys = page.getByRole('textbox', { name: /Keys/ })
  await keys.fill('0')
  await keys.press('Enter')
  await lastStep(page).click()
  await expect(status(page)).toContainText('Inserted 1 of 1 key')
  await page.getByRole('button', { name: 'Use this heap' }).click()
  await expect(page).toHaveURL(/\/heap\/build$/)
  await expect(array(page).getByRole('listitem').first()).toContainText('0, index 0')
})

test('sorts with heap sort, the sorted keys set apart at the end', async ({ page }) => {
  await page.goto('/heap/run/heap-sort')
  await lastStep(page).click()
  await expect(status(page)).toContainText('Sorted: largest first')
  // every key has left the tree
  await expect(heapCanvas(page).locator('[data-node-id]')).toHaveCount(0)
  await expect(array(page).getByRole('listitem')).toHaveCount(20)
})

test('adds a key on a phone, typed in the details sheet', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the phone layout')
  await page.goto('/heap/build')
  await expect(array(page).getByRole('listitem')).toHaveCount(20)
  await page.getByRole('button', { name: 'Add key' }).click()
  // the inspector's sheet opens with the new key's field
  const field = page.getByRole('textbox', { name: 'Key' })
  await expect(field).toBeFocused()
  await field.fill('0')
  await field.press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(array(page).getByRole('listitem').last()).toContainText('0, index 20')
})
