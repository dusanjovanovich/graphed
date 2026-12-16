// What each route of the built app loads, read from apps/web/dist. Shared
// by the size budgets (.size-limit.js) and the bundle report
// (scripts/bundle-report.mjs), so both measure the same files.
import { readdirSync, readFileSync } from 'node:fs'

export const dist = 'apps/web/dist'

const read = (path) => readFileSync(path, 'utf8')

// The initial JS is every script index.html loads or preloads, read from
// the built page, so a new shared chunk can't slip past the budget.
export function initialScripts() {
  const html = read(`${dist}/index.html`)
  return [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map(
    ([, file]) => `${dist}/${file}`,
  )
}

// the stylesheets the page links (stale files from earlier builds may
// remain in dist when turbo restores a cached build)
export function stylesheets() {
  const html = read(`${dist}/index.html`)
  return [...html.matchAll(/href="\/(assets\/[^"]+\.css)"/g)].map(([, file]) => `${dist}/${file}`)
}

// A lazy route is the chunk the initial JS imports dynamically, plus every
// chunk it imports statically that isn't loaded already: the initial JS,
// and the routes named in `after` (the app's views load inside the shell).
// Rolldown names shared chunks by heuristic, so they are read from the
// built files, not named here.
export function route(name, after = []) {
  const initial = initialScripts()
  const lazy = new RegExp(String.raw`import\([\x60"']\./(${name}-[^\x60"']+\.js)`)
  const entry = initial.map((path) => lazy.exec(read(path))?.[1]).find(Boolean)
  if (!entry) throw new Error(`No lazy chunk for ${name}`)
  const loaded = new Set([...initial, ...after.flatMap((before) => route(before))])
  const files = new Set()
  const visit = (file) => {
    const path = `${dist}/assets/${file}`
    if (files.has(path) || loaded.has(path)) return
    files.add(path)
    for (const [, dep] of read(path).matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) visit(dep)
  }
  visit(entry)
  return [...files]
}

// A chunk a route loads on its own (a structure's algorithm texts), with
// whatever it imports that the routes in `after` haven't loaded already.
export function chunk(name, after = []) {
  const loaded = new Set([...initialScripts(), ...after.flatMap((before) => route(before))])
  const entry = readdirSync(`${dist}/assets`).find(
    (file) => file.startsWith(`${name}-`) && file.endsWith('.js'),
  )
  if (!entry) throw new Error(`No chunk for ${name}`)
  const files = new Set()
  const visit = (file) => {
    const path = `${dist}/assets/${file}`
    if (files.has(path) || loaded.has(path)) return
    files.add(path)
    for (const [, dep] of read(path).matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) visit(dep)
  }
  visit(entry)
  return [...files]
}

// the measured routes, in the order a visitor meets them
export function routes() {
  return {
    initial: initialScripts(),
    landing: route('landing-route'),
    'shell and Build': [...route('app-layout'), ...route('editor', ['app-layout'])],
    Run: route('run', ['app-layout', 'editor']),
    Learn: route('learn', ['app-layout', 'editor']),
    'graph algorithm texts': chunk('algorithms-graph', ['app-layout', 'editor', 'run']),
    'tree algorithm texts': chunk('algorithms-tree', ['app-layout', 'editor', 'run']),
    'heap algorithm texts': chunk('algorithms-heap', ['app-layout', 'editor', 'run']),
    'B-tree algorithm texts': chunk('algorithms-btree', ['app-layout', 'editor', 'run']),
    'trie algorithm texts': chunk('algorithms-trie', ['app-layout', 'editor', 'run']),
    'Huffman algorithm texts': chunk('algorithms-huffman', ['app-layout', 'editor', 'run']),
    'union-find algorithm texts': chunk('algorithms-union-find', ['app-layout', 'editor', 'run']),
    'segment-tree algorithm texts': chunk('algorithms-segment-tree', [
      'app-layout',
      'editor',
      'run',
    ]),
    // each structure's algorithms, loaded when Run or Learn shows it
    'graph algorithms': chunk('graph-algorithms', ['app-layout', 'editor', 'run']),
    'tree algorithms': chunk('tree-algorithms', ['app-layout', 'editor', 'run']),
    'heap algorithms': chunk('heap-algorithms', ['app-layout', 'editor', 'run']),
    'B-tree algorithms': chunk('btree-algorithms', ['app-layout', 'editor', 'run']),
    'trie algorithms': chunk('trie-algorithms', ['app-layout', 'editor', 'run']),
    'Huffman algorithms': chunk('huffman-algorithms', ['app-layout', 'editor', 'run']),
    'union-find algorithms': chunk('union-find-algorithms', ['app-layout', 'editor', 'run']),
    'segment-tree algorithms': chunk('segment-tree-algorithms', ['app-layout', 'editor', 'run']),
    // every algorithm's code listings, loaded when Run's Code tab or a
    // Learn page first shows one
    'code listings': chunk('code-listings', ['app-layout', 'editor', 'run']),
    // Learn's C++ page on top of Learn, and each structure's C++ (its
    // headers, highlighted), loaded by its page
    'C++ page': chunk('cpp-route', ['app-layout', 'editor', 'learn']),
    ...Object.fromEntries(
      ['graph', 'tree', 'heap', 'btree', 'trie', 'huffman', 'union-find', 'segment-tree'].map(
        (kind) => [`${kind} C++`, chunk(`cpp-${kind}`, ['app-layout', 'editor', 'learn'])],
      ),
    ),
    // each structure's C++ starter (its headers as text, for the copy
    // button), loaded after its page
    ...Object.fromEntries(
      ['graph', 'tree', 'heap', 'btree', 'trie', 'huffman', 'union-find', 'segment-tree'].map(
        (kind) => [
          `${kind} C++ starter`,
          chunk(`cpp-starter-${kind}`, ['app-layout', 'editor', 'learn']),
        ],
      ),
    ),
    CSS: stylesheets(),
  }
}
