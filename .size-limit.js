// Bundle budgets, brotli, checked by `pnpm size` after `pnpm build`. What
// each route loads is read from the build (scripts/bundle-routes.mjs);
// `pnpm bundle:report` shows the sizes per route. A limit sits just above
// what is measured; a raise says why in its commit message.
import { routes } from './scripts/bundle-routes.mjs'

const measured = routes()

export default [
  // what every page loads first: the router, the providers, the store with
  // the graph's document, the canvas controller, and every structure's
  // names and reasons (the landing page, the shell and Build are lazy, and
  // every other structure's document loads with its views)
  { name: 'app: initial JS', path: measured.initial, limit: '171.5 kB' },
  // the landing page on top of it: the graph world (its camera, discs and
  // map), each node's text, the menus and the display type (the menus' Radix
  // is the one copy the command palette shares too: 11 B more than its own)
  { name: 'app: landing route', path: measured.landing, limit: '56.85 kB' },
  // the page itself: its head, the first frame painted before any script
  // (the landing's header and opening in four languages), and the line it
  // shows when the app doesn't start
  { name: 'app: the page (HTML)', path: 'apps/web/dist/index.html', limit: '6.25 kB' },
  // a Learn page: the same, with its note's whole text for readers without
  // JavaScript
  {
    name: 'app: a Learn page (HTML)',
    path: 'apps/web/dist/graph/learn/dijkstra.html',
    limit: '7 kB',
  },
  // a C++ page: the same, with its note's headings and paragraphs for
  // readers without JavaScript (the code is left out); the tree's note is
  // the longest
  {
    name: 'app: a C++ page (HTML)',
    path: 'apps/web/dist/tree/learn/cpp.html',
    limit: '8.5 kB',
  },
  // the app's first screen on top of the initial JS: the top bar, the rail,
  // the dialogs' provider and the Build view with the graph's editor (another
  // structure's editor loads when its Build first shows; the palette and
  // the shortcuts sheet on first open)
  { name: 'app: shell and Build', path: measured['shell and Build'], limit: '103 kB' },
  // Run on top of the shell: the picker, the narration bar, the timeline,
  // the code and the note in its pane, and the graph's canvas (another
  // structure's Run parts and every structure's algorithms load on their
  // own)
  { name: 'app: Run route', path: measured.Run, limit: '41 kB' },
  // Learn on top of the shell: the note layout, its navigation, its run
  // card and the way to the C++ page
  { name: 'app: Learn route', path: measured.Learn, limit: '17.75 kB' },
  // a structure's algorithm texts in every language, loaded when Run or
  // Learn shows that structure
  {
    name: 'app: graph algorithm texts',
    path: measured['graph algorithm texts'],
    limit: '7 kB',
  },
  {
    name: 'app: tree algorithm texts',
    path: measured['tree algorithm texts'],
    limit: '8 kB',
  },
  {
    name: 'app: heap algorithm texts',
    path: measured['heap algorithm texts'],
    limit: '4 kB',
  },
  {
    name: 'app: B-tree algorithm texts',
    path: measured['B-tree algorithm texts'],
    limit: '4 kB',
  },
  { name: 'app: trie algorithm texts', path: measured['trie algorithm texts'], limit: '3 kB' },
  {
    name: 'app: Huffman algorithm texts',
    path: measured['Huffman algorithm texts'],
    limit: '3 kB',
  },
  {
    name: 'app: union-find algorithm texts',
    path: measured['union-find algorithm texts'],
    limit: '2.5 kB',
  },
  {
    name: 'app: segment-tree algorithm texts',
    path: measured['segment-tree algorithm texts'],
    limit: '3 kB',
  },
  // a structure's algorithms, loaded when Run or Learn shows that structure,
  // with the structure's own engine code they share with its views (its
  // schema among it: links and files check a structure only once they
  // name it)
  { name: 'app: graph algorithms', path: measured['graph algorithms'], limit: '3.5 kB' },
  { name: 'app: tree algorithms', path: measured['tree algorithms'], limit: '8.5 kB' },
  { name: 'app: heap algorithms', path: measured['heap algorithms'], limit: '5 kB' },
  { name: 'app: B-tree algorithms', path: measured['B-tree algorithms'], limit: '6 kB' },
  { name: 'app: trie algorithms', path: measured['trie algorithms'], limit: '4 kB' },
  { name: 'app: Huffman algorithms', path: measured['Huffman algorithms'], limit: '4 kB' },
  { name: 'app: union-find algorithms', path: measured['union-find algorithms'], limit: '4.5 kB' },
  {
    name: 'app: segment-tree algorithms',
    path: measured['segment-tree algorithms'],
    limit: '4 kB',
  },
  // every algorithm's code listings in TypeScript, Python and C++, one chunk
  // loaded when Run's Code tab or a Learn page first shows one, highlighted
  // while building
  { name: 'app: code listings', path: measured['code listings'], limit: '20 kB' },
  // Learn's C++ page on top of Learn: its layout, the copy button and
  // the pages' texts (each structure's heading and lead) in every language
  { name: 'app: C++ page', path: measured['C++ page'], limit: '9 kB' },
  // each structure's C++ headers, cut into sections and highlighted while
  // building, loaded by its C++ page: one budget per structure (the graph's
  // and the tree's, about 1,000 lines each, are the largest)
  ...Object.entries({
    graph: '7 kB',
    tree: '6.5 kB',
    heap: '6.5 kB',
    btree: '6.5 kB',
    trie: '6.5 kB',
    huffman: '6.5 kB',
    'union-find': '6.5 kB',
    'segment-tree': '6.5 kB',
  }).map(([kind, limit]) => ({
    name: `app: the ${kind} C++`,
    path: measured[`${kind} C++`],
    limit,
  })),
  // each structure's C++ starter, the headers the copy button copies as
  // they are on disk (the graph's two and the tree's three the largest)
  ...['graph', 'tree', 'heap', 'btree', 'trie', 'huffman', 'union-find', 'segment-tree'].map(
    (kind) => ({
      name: `app: the ${kind} C++ starter`,
      path: measured[`${kind} C++ starter`],
      limit: '5.5 kB',
    }),
  ),
  // the stylesheets the page links (stale files from earlier builds may
  // remain in dist when turbo restores a cached build)
  { name: 'app: CSS', path: measured.CSS, limit: '14 kB' },
  // the landing page's screenshots for one theme (the other theme's are
  // never downloaded), WebP at 1440 px
  {
    name: 'landing: screenshots, one theme',
    path: ['build', 'run', 'learn', 'cpp'].map(
      (shot) => `apps/web/src/features/landing/shots/${shot}-dark.webp`,
    ),
    limit: '225 kB',
    brotli: false,
  },
  // the same at 720 px, what phones and standard-density screens fetch
  {
    name: 'landing: screenshots at 720 px, one theme',
    path: ['build', 'run', 'learn', 'cpp'].map(
      (shot) => `apps/web/src/features/landing/shots/${shot}-dark-720.webp`,
    ),
    limit: '90 kB',
    brotli: false,
  },
  // each structure's screenshot in "Pick what to build", loaded when its
  // tab shows: one budget per file, so every later structure is held to it
  ...['graph', 'tree', 'heap', 'btree', 'trie', 'huffman', 'union-find', 'segment-tree'].map(
    (kind) => ({
      name: `landing: the ${kind} structure's screenshot`,
      path: `apps/web/src/features/landing/shots/structure-${kind}-dark.webp`,
      limit: '45 kB',
      brotli: false,
    }),
  ),
]
