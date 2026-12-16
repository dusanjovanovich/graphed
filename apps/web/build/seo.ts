import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import type { Plugin } from 'vite'

import { withAppFrame, withNoteFrame } from './first-frame.ts'
import { renderNote } from './note-frame.ts'
import { routeHeads, withHead } from './route-heads.ts'
import {
  STRUCTURES,
  DESCRIPTION,
  NAME,
  robots,
  securityTxt,
  sitemap,
  sitePaths,
  structuredData,
  TITLE,
} from './site.ts'

export { STRUCTURES, robots, securityTxt, sitemap, sitePaths, structuredData }

// What search engines and link previews read: the page's head (canonical
// address, Open Graph and Twitter cards, structured data), a <noscript>
// summary with links for crawlers that don't run JavaScript, robots.txt
// and the sitemap. The app is a single page; every route is in the sitemap
// so each can be found and indexed on its own.

// The date of the last commit (what the pages were last changed by), so a
// rebuild of the same code doesn't tell crawlers every page is new. The
// build date where there is no git history (a source download).
function lastChanged(): string {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cs'], { encoding: 'utf8' }).trim()
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

const meta = (attribute: 'name' | 'property', key: string, content: string) => ({
  tag: 'meta',
  attrs: { [attribute]: key, content },
  injectTo: 'head' as const,
})

export function seoPlugin(site: string): Plugin {
  return {
    name: 'graphed:seo',
    transformIndexHtml() {
      const image = `${site}/og-image.png`
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: `${site}/` }, injectTo: 'head' },
        {
          tag: 'link',
          attrs: { rel: 'sitemap', type: 'application/xml', href: '/sitemap.xml' },
          injectTo: 'head',
        },
        meta('property', 'og:type', 'website'),
        meta('property', 'og:site_name', NAME),
        meta('property', 'og:title', TITLE),
        meta('property', 'og:description', DESCRIPTION),
        meta('property', 'og:url', `${site}/`),
        meta('property', 'og:image', image),
        meta('property', 'og:image:width', '1200'),
        meta('property', 'og:image:height', '630'),
        meta(
          'property',
          'og:image:alt',
          'Graphed’s landing page: step through algorithms on graphs, trees and more you build',
        ),
        meta('property', 'og:locale', 'en_US'),
        meta('property', 'og:locale:alternate', 'de_DE'),
        meta('property', 'og:locale:alternate', 'sr_RS'),
        meta('name', 'twitter:card', 'summary_large_image'),
        meta('name', 'twitter:title', TITLE),
        meta('name', 'twitter:description', DESCRIPTION),
        meta('name', 'twitter:image', image),
        {
          tag: 'script',
          attrs: { type: 'application/ld+json' },
          children: JSON.stringify(structuredData(site)),
          injectTo: 'head',
        },
        {
          tag: 'noscript',
          children: noscript(),
          injectTo: 'body',
        },
      ]
    },
    // every route but `/` as its own page with its own head (route-heads.ts)
    // and the app's first frame; a Learn page also carries its note, and a
    // C++ page its own (notes/cpp-<kind>). A page is `<route>.html`, not
    // `<route>/index.html`: static hosts serve a folder's index at the
    // address with a trailing slash and redirect the one without, which is
    // the address the app, the canonical links and the sitemap use.
    async writeBundle(options) {
      const dir = options.dir ?? 'dist'
      const html = withAppFrame(readFileSync(join(dir, 'index.html'), 'utf8'))
      writeFileSync(join(dir, '404.html'), notFoundPage(html))
      await Promise.all(
        routeHeads(site)
          .filter((h) => h.path !== '/')
          .map(async (head) => {
            mkdirSync(dirname(join(dir, head.path)), { recursive: true })
            const page = withHead(html, site, head)
            const [, kind, id] = /^\/([\w-]+)\/learn\/([\w-]+)$/.exec(head.path) ?? []
            const note = id ? await renderNote(id === 'cpp' ? `cpp-${kind}` : id) : undefined
            writeFileSync(join(dir, `${head.path}.html`), note ? withNoteFrame(page, note) : page)
          }),
      )
    },
    generateBundle() {
      const today = lastChanged()
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots(site) })
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(site, today) })
      this.emitFile({
        type: 'asset',
        fileName: '.well-known/security.txt',
        source: securityTxt(site, today),
      })
    },
  }
}

// What the host serves, with status 404, at an address that is no page: the
// app's first frame, so the app still opens and shows its own not-found
// view, but with no canonical address and noindex, so it's never listed.
export function notFoundPage(html: string): string {
  return html
    .replace(/<link rel="canonical"[^>]*>/, '')
    .replace(/<meta property="og:url"[^>]*>/, '')
    .replace('</head>', '<meta name="robots" content="noindex"></head>')
}

// for crawlers and readers without JavaScript: what Graphed is, and links
// to every page
function noscript(): string {
  const links = sitePaths()
    .slice(1)
    .map((path) => `<li><a href="${path}">${path}</a></li>`)
    .join('')
  return `<main><h1>${TITLE}</h1><p>${DESCRIPTION}</p><p>Graphed runs in your browser and needs JavaScript.</p><ul>${links}</ul></main>`
}
