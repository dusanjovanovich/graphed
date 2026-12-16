import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// What the specs share: the app's parts by their accessible names (one
// place to change when a name does), picking an algorithm, and checking
// accessibility.

// axe reads the DOM, not the browser engine, so it runs on the desktop
// project only, and on a phone where a test asks (the phone's own layout:
// the bottom bar, the sheets, the landing's spine). The rest of a test runs
// in every project as before.
export async function expectAccessible(
  page: Page,
  {
    include,
    exclude,
    phone = false,
    label = '',
  }: { include?: string; exclude?: string; phone?: boolean; label?: string } = {},
) {
  const project = test.info().project.name
  if (project !== 'desktop' && !(phone && project === 'phone')) return
  let axe = new AxeBuilder({ page })
  if (include) axe = axe.include(include)
  if (exclude) axe = axe.exclude(exclude)
  const { violations } = await axe.analyze()
  expect(violations.map((v) => `${label}${v.id}: ${v.help}`)).toEqual([])
}

export const canvas = (page: Page) => page.getByRole('group', { name: 'Graph canvas' })
export const nodes = (page: Page) => canvas(page).locator('[data-node-id]')
export const caption = (page: Page) => page.getByRole('status', { name: 'Current step' })
export const timeline = (page: Page) => page.getByRole('group', { name: 'Playback' })

// Every canvas on screen holds still (the layout has rested and the camera
// isn't gliding): what a test waits for before it reads positions or the
// view, instead of waiting on the clock.
export async function canvasSettled(page: Page) {
  await expect(page.locator('svg[data-settled="false"]:visible')).toHaveCount(0)
  await expect(page.locator('svg[data-gliding]:visible')).toHaveCount(0)
  await expect(page.locator('svg[data-settled="true"]:visible').first()).toBeVisible()
}

// Each structure's pages, for the test that opens every structure's views
// (structures.spec.ts): its Build view, an algorithm to run and a note. A
// new structure adds its entry here.
export const structurePages = [
  {
    kind: 'graph',
    canvas: 'Graph canvas',
    rail: 'Graph',
    build: '/graph/build',
    run: '/graph/run/bfs',
    learn: '/graph/learn/bfs',
  },
  {
    kind: 'tree',
    canvas: 'Tree canvas',
    rail: 'Tree',
    build: '/tree/build',
    run: '/tree/run/inorder',
    learn: '/tree/learn/levelorder',
  },
  {
    kind: 'heap',
    canvas: 'Heap canvas',
    rail: 'Heap',
    build: '/heap/build',
    run: '/heap/run/heap-extract',
    learn: '/heap/learn/heapify',
  },
  {
    kind: 'btree',
    canvas: 'B-tree canvas',
    rail: 'B-tree',
    build: '/btree/build',
    run: '/btree/run/btree-insert',
    learn: '/btree/learn/btree-insert',
  },
  {
    kind: 'trie',
    canvas: 'Trie canvas',
    rail: 'Trie',
    build: '/trie/build',
    run: '/trie/run/trie-insert',
    learn: '/trie/learn/trie-prefix',
  },
  {
    kind: 'huffman',
    canvas: 'Huffman canvas',
    rail: 'Huffman',
    build: '/huffman/build',
    run: '/huffman/run/huffman-build',
    learn: '/huffman/learn/huffman-build',
  },
  {
    kind: 'union-find',
    canvas: 'Union-find canvas',
    rail: 'Union',
    build: '/union-find/build',
    run: '/union-find/run/uf-union',
    learn: '/union-find/learn/uf-find',
  },
  {
    kind: 'segment-tree',
    canvas: 'Segment tree canvas',
    rail: 'Segments',
    build: '/segment-tree/build',
    run: '/segment-tree/run/segtree-query',
    learn: '/segment-tree/learn/segtree-query',
  },
] as const

// Picks an algorithm from the Run view's menu. An entry's name starts with
// the algorithm's full name, then what it does and what it costs.
export async function pickAlgorithm(page: Page, short: string, full: string) {
  // the Run view loads on first use
  await page.getByRole('status', { name: 'Current step' }).waitFor()
  await page.getByRole('button', { name: /^Algorithm: / }).click()
  const name = new RegExp(`^${full.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)
  await page.getByRole('menuitemradio', { name }).click()
  await page.getByRole('button', { name: `Algorithm: ${short}` }).waitFor()
}

// The language the app opens in, as the app stores it (the locale's name,
// plain): set before every page this one loads.
export async function openInLanguage(page: Page, locale: string) {
  await page.addInitScript((value) => localStorage.setItem('graphed:locale:v1', value), locale)
}
