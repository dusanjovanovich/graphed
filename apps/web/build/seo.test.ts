import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { registry, structures } from '@graphed/engine'

import { routeHeads, withHead } from './route-heads'
import {
  notFoundPage,
  robots,
  securityTxt,
  sitemap,
  sitePaths,
  STRUCTURES,
  structuredData,
} from './seo'
import { DESCRIPTION } from './site'

describe('search engines', () => {
  it('list every structure and algorithm the app has, and only those', () => {
    const sorted = (list: readonly string[]) => list.toSorted((a, b) => a.localeCompare(b))
    expect(sorted(Object.keys(STRUCTURES))).toEqual(sorted(structures.all.map((s) => s.kind)))
    for (const [kind, ids] of Object.entries(STRUCTURES)) {
      expect([...ids].toSorted()).toEqual(
        registry
          .algorithmsFor(kind)
          .map((a) => a.id)
          .toSorted(),
      )
    }
  })

  it('get a sitemap of every page and a robots file that points at it', () => {
    const xml = sitemap('https://example.org', '2026-11-09')
    for (const path of sitePaths()) expect(xml).toContain(`<loc>https://example.org${path}</loc>`)
    expect(xml).toContain('<lastmod>2026-11-09</lastmod>')
    expect(sitePaths()).toContain('/graph/learn/dijkstra')
    expect(robots('https://example.org')).toContain('Sitemap: https://example.org/sitemap.xml')
  })

  it('describe the app as a free educational web application', () => {
    const data = structuredData('https://example.org')
    expect(data).toMatchObject({
      '@type': 'WebApplication',
      isAccessibleForFree: true,
      applicationCategory: 'EducationalApplication',
      url: 'https://example.org/',
    })
  })
})

describe('pages of their own', () => {
  const site = 'https://example.org'
  const html = `<head><title>x</title><meta
      name="description"
      content="x"
    /><link rel="canonical" href="https://example.org/"><meta property="og:url" content="https://example.org/"><meta property="og:title" content="x"><meta property="og:description" content="x"><meta name="twitter:title" content="x"><meta name="twitter:description" content="x"><script type="application/ld+json">{}</script></head>`

  it('give every route its own head', () => {
    const heads = routeHeads(site)
    expect(heads.map((h) => h.path).toSorted()).toEqual(sitePaths().toSorted())
    expect(new Set(heads.map((h) => h.title)).size).toBe(heads.length)
    for (const head of heads) {
      expect(head.title).not.toMatch(/\{|\}/)
      // each structure's own texts, never an empty one
      expect(head.title).not.toBe('')
      expect(head.description).not.toBe('')
    }
  })

  it('point each page at itself, with its own texts and structured data', () => {
    const learn = routeHeads(site).find((h) => h.path === '/graph/learn/dijkstra')!
    const page = withHead(html, site, learn)
    expect(page).toContain("<title>Dijkstra's shortest paths: how it works · Graphed</title>")
    expect(page).toContain('href="https://example.org/graph/learn/dijkstra"')
    expect(page).toContain('og:url" content="https://example.org/graph/learn/dijkstra"')
    expect(page).toMatch(/name="description"\s+content="How Dijkstra/)
    expect(page).toContain('"@type":"LearningResource"')
    expect(page).toContain('"teaches":"Dijkstra\'s shortest paths"')
    expect(page).not.toContain('content="x"')
  })

  it('write a title as it is, whatever characters it holds', () => {
    const head = { path: '/x', title: 'Costs $1 & $& <b>"more"</b>', description: '', data: {} }
    const page = withHead(html, site, head)
    expect(page).toContain(
      '<title>Costs $1 &amp; $&amp; &lt;b&gt;&quot;more&quot;&lt;/b&gt;</title>',
    )
    expect(page).toContain('og:title" content="Costs $1 &amp; $&amp; &lt;b&gt;')
  })

  it('give each structure a C++ page, with its own title and structured data', () => {
    expect(sitePaths()).toContain('/tree/learn/cpp')
    const cpp = routeHeads(site).find((h) => h.path === '/tree/learn/cpp')!
    const page = withHead(html, site, cpp)
    expect(page).toContain('<title>Build a binary search tree in C++ · Graphed</title>')
    expect(page).toContain('"programmingLanguage":"C++"')
    expect(cpp.description).toMatch(/^A binary search tree /)
  })
})

describe('the site description', () => {
  it('is the same in index.html as in the built pages (it names the algorithms)', () => {
    const html = readFileSync(join(import.meta.dirname, '../index.html'), 'utf8')
    const meta = /name="description"\s+content="([^"]*)"/.exec(html)?.[1]
    expect(meta).toBe(DESCRIPTION)
  })

  it('counts the algorithms there are, here and in the manifest', () => {
    const count = Object.values(STRUCTURES).flat().length
    const manifest = JSON.parse(
      readFileSync(join(import.meta.dirname, '../public/manifest.webmanifest'), 'utf8'),
    ) as { description: string }
    expect(DESCRIPTION).toContain(`${count} algorithms`)
    expect(manifest.description).toContain(`${count} algorithms`)
  })
})

describe('the files beside the pages', () => {
  it('say how to report a vulnerability, until a year after the code changed', () => {
    const text = securityTxt('https://example.org', '2026-12-16')
    expect(text).toMatch(/^Contact: https:\/\/github\.com\/.+\/security\/advisories\/new$/m)
    expect(text).toContain('Expires: 2027-12-11T00:00:00Z')
    expect(text).toContain('Canonical: https://example.org/.well-known/security.txt')
  })

  it('answer an address that is no page with the app, unlisted', () => {
    const html =
      '<head><link rel="canonical" href="https://example.org/"><meta property="og:url" content="https://example.org/"></head><body><div id="root"></div></body>'
    const page = notFoundPage(html)
    expect(page).not.toContain('canonical')
    expect(page).not.toContain('og:url')
    expect(page).toContain('<meta name="robots" content="noindex"></head>')
    expect(page).toContain('id="root"')
  })
})
