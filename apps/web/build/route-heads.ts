// A <head> per route, written as dist/<route>.html at build time, so
// crawlers and link previews that don't run JavaScript see each page's own
// title, description, canonical address and structured data. The app is
// the same everywhere; only the head differs. Texts are the English
// message catalogs (the app's and the engine's).
import { join } from 'node:path'

import { messageKey, readCatalog, type Catalog } from './catalog.ts'
import { escape } from './escape.ts'
import { STRUCTURES, structuredData } from './site.ts'

const root = join(import.meta.dirname, '../../..')
// a catalog's plain texts, by its path from the repository's root
const read = (path: string) => readCatalog(join(root, path))

export interface RouteHead {
  path: string
  title: string
  description: string
  data: object
}

const fill = (text: string | undefined, algorithm: string) =>
  (text ?? '').replace('{algorithm}', algorithm)

function breadcrumb(site: string, items: readonly [string, string][]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: `${site}${path}`,
    })),
  }
}

export function routeHeads(site: string): RouteHead[] {
  const app = read('apps/web/messages/en.json')
  const home: RouteHead = {
    path: '/',
    title: app['landing_title'] ?? 'Graphed',
    description: app['landing_heroLead'] ?? '',
    data: structuredData(site),
  }
  return [
    home,
    ...Object.entries(STRUCTURES).flatMap(([kind, ids]) => structureHeads(site, app, kind, ids)),
  ]
}

// a structure's Build page, and a Run and a Learn page per algorithm
function structureHeads(
  site: string,
  app: Catalog,
  kind: string,
  algorithms: readonly string[],
): RouteHead[] {
  const engine = read(`packages/engine/src/algorithms/${kind}/messages/en.json`)
  const key = messageKey(kind)
  const build: RouteHead = {
    path: `/${kind}/build`,
    title: app[`meta_${key}Build`] ?? '',
    description: app[`meta_${key}BuildDescription`] ?? '',
    data: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: app[`meta_${key}Build`],
      url: `${site}/${kind}/build`,
      breadcrumb: breadcrumb(site, [
        ['Graphed', '/'],
        ['Build', `/${kind}/build`],
      ]),
    },
  }
  const perAlgorithm = algorithms.flatMap((id) => {
    const name = engine[`${id}_name`] ?? id
    const run = `/${kind}/run/${id}`
    const learn = `/${kind}/learn/${id}`
    return [
      {
        path: run,
        title: fill(app['meta_run'], name),
        description: fill(app[`meta_${key}RunDescription`], name),
        data: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: fill(app['meta_run'], name),
          url: `${site}${run}`,
          breadcrumb: breadcrumb(site, [
            ['Graphed', '/'],
            ['Run', `/${kind}/run`],
            [name, run],
          ]),
        },
      },
      {
        path: learn,
        title: fill(app['meta_learn'], name),
        description: fill(app['meta_learnDescription'], name),
        data: {
          '@context': 'https://schema.org',
          '@type': 'LearningResource',
          name: fill(app['meta_learn'], name),
          url: `${site}${learn}`,
          teaches: name,
          learningResourceType: 'Explanation',
          educationalLevel: 'Intermediate',
          inLanguage: ['en', 'de', 'sr'],
          isAccessibleForFree: true,
          breadcrumb: breadcrumb(site, [
            ['Graphed', '/'],
            ['Learn', `/${kind}/learn`],
            [name, learn],
          ]),
        },
      },
    ]
  })
  return [build, ...perAlgorithm, cppHead(site, app, kind, key)]
}

// the structure's C++ page: its heading is its title, its lead the
// description
function cppHead(site: string, app: Catalog, kind: string, key: string): RouteHead {
  const heading = app[`cpp_${key}Title`] ?? ''
  const lead = app[`cpp_${key}Lead`] ?? ''
  const path = `/${kind}/learn/cpp`
  return {
    path,
    title: (app['meta_cpp'] ?? '').replace('{title}', heading),
    description: lead,
    data: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: heading,
      url: `${site}${path}`,
      mainEntity: { '@type': 'SoftwareSourceCode', name: heading, programmingLanguage: 'C++' },
      breadcrumb: breadcrumb(site, [
        ['Graphed', '/'],
        ['Learn', `/${kind}/learn`],
        ['C++', path],
      ]),
    },
  }
}

// Writes an attribute's value after the text a pattern captures. Every
// replacement here is a function: in a replacement string `$1` or `$&` in a
// title would be read as a group.
const attribute = (pattern: RegExp, value: string) => (page: string) =>
  page.replace(pattern, (_, open: string) => `${open}${value}"`)

// The built index.html with one route's head: title, description,
// canonical address, Open Graph and Twitter texts, structured data.
export function withHead(html: string, site: string, head: RouteHead): string {
  const url = `${site}${head.path}`
  const title = escape(head.title)
  const description = escape(head.description)
  const data = JSON.stringify(head.data).replaceAll('<', '\\u003c')
  return [
    (page: string) => page.replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`),
    attribute(/(<meta\s+name="description"\s+content=")[^"]*"/, description),
    attribute(/(<link rel="canonical" href=")[^"]*"/, url),
    attribute(/(<meta property="og:url" content=")[^"]*"/, url),
    attribute(/(<meta property="og:title" content=")[^"]*"/, title),
    attribute(/(<meta property="og:description" content=")[^"]*"/, description),
    attribute(/(<meta name="twitter:title" content=")[^"]*"/, title),
    attribute(/(<meta name="twitter:description" content=")[^"]*"/, description),
    (page: string) =>
      page.replace(
        /(<script type="application\/ld\+json">)[\s\S]*?(<\/script>)/,
        (_, open: string, close: string) => `${open}${data}${close}`,
      ),
  ].reduce((page, write) => write(page), html)
}
