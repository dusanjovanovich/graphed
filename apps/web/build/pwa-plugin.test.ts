import { describe, expect, it } from 'vitest'

import { splitCache, withScreenshots } from './pwa-plugin'
import { isAppRoute } from './sw-navigation'

describe('service worker caches', () => {
  it('precaches the app and leaves the landing pictures for first use', () => {
    const { precache, onUse } = splitCache([
      '/assets/index-abc.js',
      '/assets/index-abc.css',
      '/assets/ubuntu-sans-latin-wght-normal-x.woff2',
      '/assets/build-dark-x.webp',
      '/og-image.png',
      '/icons/icon-192.png',
      '/manifest.webmanifest',
    ])
    expect(precache).toEqual([
      '/',
      '/assets/index-abc.css',
      '/assets/index-abc.js',
      '/assets/ubuntu-sans-latin-wght-normal-x.woff2',
      '/icons/icon-192.png',
      '/manifest.webmanifest',
    ])
    expect(onUse).toEqual(['/assets/build-dark-x.webp', '/og-image.png'])
  })
})

describe('the web manifest', () => {
  it('shows the landing screenshots in the install dialog, by their built names', () => {
    const manifest = withScreenshots(
      { name: 'Graphed' },
      ['assets/build-dark-a1.webp', 'assets/build-light-b2.webp', 'assets/run-dark-c3.webp'],
      { landing_buildShot: 'The Build view' },
    )
    expect(manifest.screenshots).toEqual([
      {
        src: '/assets/build-dark-a1.webp',
        sizes: '1440x900',
        type: 'image/webp',
        form_factor: 'wide',
        label: 'The Build view',
      },
      {
        src: '/assets/run-dark-c3.webp',
        sizes: '1440x900',
        type: 'image/webp',
        form_factor: 'wide',
        label: 'run',
      },
    ])
  })
})

describe('navigations the service worker answers with the app', () => {
  it('are routes; files are fetched as themselves', () => {
    for (const path of ['/', '/graph/build', '/tree/learn/bst-insert', '/no/such/page'])
      expect.soft(isAppRoute(path)).toBe(true)
    for (const path of [
      '/robots.txt',
      '/sitemap.xml',
      '/.well-known/security.txt',
      '/og-image.png',
    ])
      expect.soft(isAppRoute(path)).toBe(false)
  })

  it('works from its source text alone, as sw.js inlines it', () => {
    // oxlint-disable-next-line typescript/no-implied-eval -- the point: sw.js gets the function as text
    const inlined = new Function(`return (${isAppRoute.toString()})`)() as typeof isAppRoute
    expect(inlined('/graph/build')).toBe(true)
    expect(inlined('/robots.txt')).toBe(false)
  })
})
