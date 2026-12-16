// What the site is: its name, texts, pages and structured data. Shared by
// the SEO plugin (seo.ts) and the per-route heads (route-heads.ts).

export const NAME = 'Graphed'
export const TITLE = 'Graphed: step through algorithms on graphs, trees and more you build'
export const DESCRIPTION =
  'Build a graph, tree, heap, B-tree, trie, Huffman code, union-find or segment tree and step through 34 algorithms, forwards and backwards, with the code in sync in pseudocode, TypeScript, Python and C++. Free, no accounts, no tracking.'

// The structures and the algorithms with a page each, by structure kind:
// plain data, because this runs in Node at build time and can't load the
// engine. build/seo.test.ts keeps it equal to the engine's registry, so a
// new structure or algorithm fails that test until it's listed here.
export const STRUCTURES: Readonly<Record<string, readonly string[]>> = {
  graph: ['bfs', 'dfs', 'dijkstra', 'topo', 'prim', 'kruskal'],
  tree: [
    'preorder',
    'inorder',
    'postorder',
    'levelorder',
    'bst-search',
    'bst-insert',
    'bst-delete',
    'avl-insert',
    'avl-delete',
    'rb-insert',
    'rb-delete',
  ],
  heap: ['heap-insert', 'heap-extract', 'heapify', 'heap-sort'],
  btree: ['btree-search', 'btree-insert', 'btree-delete'],
  trie: ['trie-search', 'trie-insert', 'trie-prefix'],
  huffman: ['huffman-build', 'huffman-encode'],
  'union-find': ['uf-union', 'uf-find'],
  'segment-tree': ['segtree-build', 'segtree-query', 'segtree-update'],
}

export function sitePaths(): string[] {
  const paths = ['/']
  for (const [kind, algorithms] of Object.entries(STRUCTURES)) {
    paths.push(`/${kind}/build`)
    for (const id of algorithms) paths.push(`/${kind}/run/${id}`)
    for (const id of algorithms) paths.push(`/${kind}/learn/${id}`)
    // the structure and its algorithms in C++
    paths.push(`/${kind}/learn/cpp`)
  }
  return paths
}

export function sitemap(site: string, today: string): string {
  const urls = sitePaths().map(
    (path) =>
      `  <url><loc>${site}${path}</loc><lastmod>${today}</lastmod><priority>${path === '/' ? '1.0' : '0.7'}</priority></url>`,
  )
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`
}

export function robots(site: string): string {
  return `# Everything is public; nothing here is private or generated per user.
User-agent: *
Allow: /

Sitemap: ${site}/sitemap.xml
`
}

// Where to report a vulnerability: the public repository's private
// advisory form (GitHub's private vulnerability reporting).
const SECURITY_CONTACT = 'https://github.com/dusanjovanovich/graphed/security/advisories/new'

// /.well-known/security.txt (RFC 9116): how to report a vulnerability. It
// expires 360 days after the code it ships with last changed, so a site
// left without a release for a year stops vouching for an old contact.
export function securityTxt(site: string, changed: string): string {
  const expires = new Date(`${changed}T00:00:00Z`)
  expires.setUTCDate(expires.getUTCDate() + 360)
  return `Contact: ${SECURITY_CONTACT}
Expires: ${expires.toISOString().replace(/\.\d{3}Z$/, 'Z')}
Preferred-Languages: en, de, sr
Canonical: ${site}/.well-known/security.txt
Policy: https://github.com/dusanjovanovich/graphed/security/policy
`
}

// schema.org: a free, browser-based educational web application
export function structuredData(site: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: NAME,
    url: `${site}/`,
    description: DESCRIPTION,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Any (runs in the browser)',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    inLanguage: ['en', 'de', 'sr'],
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    image: `${site}/og-image.png`,
  }
}
