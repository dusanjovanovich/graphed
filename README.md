# Graphed: an interactive algorithm and data structure visualizer

Build a graph, a tree, a heap or another data structure, pick an algorithm and **step through it, forwards and backwards**. The queue, the distances, the call stack and the active line of code move together with the picture. Graphed covers **eight data structures and thirty-four algorithms**. Each algorithm comes with a short explanation and its code in pseudocode, TypeScript, Python and C++. Graphed runs entirely in your browser: no accounts, no ads, no analytics, and it works offline.

**[Open Graphed →](https://graphed-app.pages.dev)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/features/landing/shots/run-dark.webp">
  <img alt="Dijkstra's shortest paths halfway through a run in Graphed: the weighted graph on the canvas, the priority queue and the distance table beside it, and the timeline below" src="apps/web/src/features/landing/shots/run-light.webp">
</picture>

Graphed is for students learning algorithms and data structures, for teachers who want to show one on a structure of their own, and for anyone preparing for coding interviews who wants to see _why_ an algorithm works, not only what it returns.

## Contents

- [Features](#features)
- [Data structures and algorithms](#data-structures-and-algorithms)
- [Build it in C++](#build-it-in-c)
- [Privacy](#privacy)
- [How it's built](#how-its-built)
- [Architecture](#architecture)
- [What's in this repository](#whats-in-this-repository)
- [Issues and security](#issues-and-security)
- [License](#license)

## Features

### Build: your structure, not a canned example

Double-click to add a node, drag from its dot to connect two, right-click for everything else. Turn on edge weights, make the graph directed, start from a preset, or paste what you already have: **edge lists, adjacency matrices or JSON**, with the line of any mistake pointed out. Every edit can be undone.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/features/landing/shots/build-dark.webp">
  <img alt="The Build view: a binary tree of 21 nodes in the editor, with the structure rail on the left and the command bar above" src="apps/web/src/features/landing/shots/build-light.webp">
</picture>

### Run: scrub an algorithm like a video

Pick an algorithm and play it, pause it or drag the timeline, one step or the whole run at a time. Each step says in a sentence what it does ("Take G, the closest one left, at distance 12: it is settled"). Beside the canvas, the algorithm's state stays in sync: its queue or stack, its distances, and the highlighted line of code. Roles are shown by colour _and_ shape, so the picture reads without colour too.

### Learn: why it works

Every algorithm has a short note: the idea, how it works step by step, what it costs in time and space, when to reach for it and what to watch out for. Its code is shown in pseudocode, TypeScript, Python and C++, all tested against the same reference implementation. A button runs it on your own structure.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/features/landing/shots/learn-dark.webp">
  <img alt="The Learn view: the note on Dijkstra's shortest paths, with its idea, its steps and a small graph to run it on" src="apps/web/src/features/landing/shots/learn-light.webp">
</picture>

### And more

- **Share a link.** A structure and the run on screen fit in a link. The data sits after the `#`, so it is never sent to a server. A structure too large for a link downloads as a JSON file instead.
- **Keyboard first.** A command palette (<kbd>⌘</kbd> <kbd>K</kbd> or <kbd>Ctrl</kbd> <kbd>K</kbd>), player keys for stepping and playing, and a sheet that lists every shortcut.
- **Works offline and installs as an app.** Once loaded, Graphed runs without a connection, and it can be installed on a phone or a desktop like an app.
- **Phones and tablets.** The editor and the player work with touch, on small screens too.
- **Four languages:** English, German, and Serbian in Latin and in Cyrillic script.
- **Light and dark themes**, following your system or chosen by hand.
- **Accessible.** Keyboard reachable throughout, with labelled controls and step narration for screen readers.

## Data structures and algorithms

| Structure                                                                            | Algorithms                                                                                                                                                                         |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Graph**: directed or not, weighted or not                                          | Breadth-first search (BFS), depth-first search (DFS), Dijkstra's shortest paths, topological sort, Prim's and Kruskal's minimum spanning trees                                     |
| **Binary tree** and **binary search tree**, with **AVL** and **red-black** balancing | Preorder, inorder, postorder and level-order traversal; search, insert and delete in a binary search tree; insert and delete in an AVL tree; insert and delete in a red-black tree |
| **Heap**: min or max, with two to four children per node                             | Insert, extract the root, heapify (bottom-up build), heap sort                                                                                                                     |
| **B-tree** of order 3 to 7                                                           | Search, insert with node splits, delete with borrowing and merges                                                                                                                  |
| **Trie** (prefix tree)                                                               | Insert, search, list every word with a prefix                                                                                                                                      |
| **Huffman coding**                                                                   | Build the Huffman tree from letter counts, encode a text bit by bit                                                                                                                |
| **Union-find** (disjoint sets)                                                       | Union by rank, find with path compression                                                                                                                                          |
| **Segment tree** over sums, minimums or maximums                                     | Build, range query, point update                                                                                                                                                   |

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/features/landing/shots/structure-graph-dark-720.webp">
        <img alt="A weighted, directed graph in the editor, one node selected" src="apps/web/src/features/landing/shots/structure-graph-light-720.webp">
      </picture>
      <br><b>Graph</b>: draw it, import it or start from a preset
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/features/landing/shots/structure-tree-dark-720.webp">
        <img alt="A red-black tree mid-insert: a red key under a red parent, about to be rotated into balance" src="apps/web/src/features/landing/shots/structure-tree-light-720.webp">
      </picture>
      <br><b>Red-black tree</b>: rotations as they happen
    </td>
  </tr>
  <tr>
    <td>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/features/landing/shots/structure-heap-dark-720.webp">
        <img alt="Heap sort midway: the heap's tree above its array, the sorted keys set apart at the end" src="apps/web/src/features/landing/shots/structure-heap-light-720.webp">
      </picture>
      <br><b>Heap sort</b>: the tree and its array, one swap at a time
    </td>
    <td>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/features/landing/shots/structure-btree-dark-720.webp">
        <img alt="A B-tree insert midway: a full node splits and its middle key goes up" src="apps/web/src/features/landing/shots/structure-btree-light-720.webp">
      </picture>
      <br><b>B-tree</b>: a full node splits, its middle key goes up
    </td>
  </tr>
  <tr>
    <td>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/features/landing/shots/structure-trie-dark-720.webp">
        <img alt="A trie listing the words that start with a prefix, the ones found numbered" src="apps/web/src/features/landing/shots/structure-trie-light-720.webp">
      </picture>
      <br><b>Trie</b>: every word with a prefix, in order
    </td>
    <td>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/features/landing/shots/structure-huffman-dark-720.webp">
        <img alt="A Huffman tree midway: the two rarest trees joined under a new node, the rest waiting" src="apps/web/src/features/landing/shots/structure-huffman-light-720.webp">
      </picture>
      <br><b>Huffman coding</b>: the code grows from the rarest letters up
    </td>
  </tr>
  <tr>
    <td>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/features/landing/shots/structure-union-find-dark-720.webp">
        <img alt="A find midway in union-find: an element pointed straight at its root, path compression in progress" src="apps/web/src/features/landing/shots/structure-union-find-light-720.webp">
      </picture>
      <br><b>Union-find</b>: path compression as a find climbs
    </td>
    <td>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/features/landing/shots/structure-segment-tree-dark-720.webp">
        <img alt="A segment tree range query midway: whole nodes used inside the range, the edges split, the rest skipped" src="apps/web/src/features/landing/shots/structure-segment-tree-light-720.webp">
      </picture>
      <br><b>Segment tree</b>: a range query, node by node
    </td>
  </tr>
</table>

## Build it in C++

Each structure also has a **"Build it in C++"** page: short notes that walk through the implementation from the node to the algorithms, with the code where it helps. Everything is written from scratch, without STL containers: every list and queue is spelled out. Then it's your turn. Copy a starter header that compiles, fill in its TODOs with hints at hand, and run the tests that tell you when you're done.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/features/landing/shots/cpp-dark.webp">
  <img alt="The C++ page for binary search trees: a short note on the node with its code, and a button to copy the starter" src="apps/web/src/features/landing/shots/cpp-light.webp">
</picture>

## Privacy

There is nothing to sign up for: no accounts, no ads, no trackers, no cookies and no telemetry. The site loads only its own files and contacts no other server; its landing page lists every request it made, read from your browser. What you build stays in your browser tab (it survives a reload and is forgotten when the tab closes) until you share it yourself. Your settings, the theme and the language, are the only things kept on the device.

## How it's built

Graphed is a static single-page app, served as plain files from a CDN, with no backend.

- **[React 19](https://react.dev)** with the React Compiler, **[React Router](https://reactrouter.com)** (every route loads its own code on demand) and **[Redux Toolkit](https://redux-toolkit.js.org)** for the documents, the editor and the player.
- **[Vite](https://vite.dev)** builds it; **[Tailwind CSS 4](https://tailwindcss.com)** styles it, from design tokens only.
- **[Paraglide](https://inlang.com/m/gerre34r/library-inlang-paraglideJs)** compiles the translations into tree-shaken functions; **[Shiki](https://shiki.style)** highlights every code listing at build time, so no highlighter ships to the browser.
- Tests: **[Vitest](https://vitest.dev)** for units and components, **[fast-check](https://fast-check.dev)** for properties, **[Playwright](https://playwright.dev)** with **axe** for end-to-end flows and accessibility on desktop, phone and WebKit.
- Tooling: TypeScript in strict mode, oxlint, Prettier, knip for dead code, size budgets per route, and load budgets (largest paint, layout shift, blocking time) on a slowed CPU.

## Architecture

A short tour of the parts in this repository. The algorithms themselves come from a closed engine as **step traces**: a list of steps, each with what changed and a message key for its sentence. The app only records, plays and draws them.

### A page, from the first byte to the first frame

```
GET /graph/run/dijkstra
  │
  ▼
graph/run/dijkstra.html ─ its own <head>: title, description, canonical address,
  │                       Open Graph card, structured data (written at build time)
  │
  ├─ first frame ─ plain HTML + CSS, painted before any script runs,
  │                already in the visitor's language
  ▼
main.tsx ─▶ router ─▶ the route's code, loaded on demand
                        │
                        └─ loader: preloads the algorithms and the note it needs
  ▼
view renders ─ reads the preloaded data with use(): no spinner, no layout shift
  │
  ▼
first frame fades out
```

The build writes one HTML file per route, so crawlers and link previews see each structure and algorithm with its own title, and the sitemap lists them all. The first frame is the reason the page never flashes empty: the top bar, the rail and the canvas's outline are there before the JavaScript is.

Data loaded on demand (notes, code listings) goes through a small resource cache rather than an effect. A loader starts it early, and the view reads it during render:

```ts
// apps/web/src/lib/resource.ts
export interface Resource<T> {
  read(key: string): Promise<Loaded<T>> // the same promise for the same key, for use()
  preload(key: string): Promise<Loaded<T>> // a route loader or a hover starts it
  retry(key: string): Promise<Loaded<T>> // a "Try again" button
  subscribe(key: string, onChange: () => void): () => void
}
```

A failed load resolves to a `FAILED` marker instead of throwing, so the view shows a retry without an error boundary.

### State: pure reducers, one place for side effects

```
             dispatch                     selectors
component ─────────────▶ reducers ─────▶ store ─────────────▶ component
                        (pure)              │
                           │                └─▶ listeners ─▶ localStorage
              undoable(reducer, { scope })                   (preferences only)
              one history per structure
```

Each structure (graph, tree, heap, B-tree, trie, Huffman, union-find, segment tree) has its own slice in `apps/web/src/store`. Undo and redo wrap a reducer per scope, so undoing in the heap leaves the graph alone, and an edit that changes nothing adds no history entry:

```ts
// apps/web/src/store/undoable.ts
const present = reducer(state.present, action)
if (present === state.present) return state // a no-op: no history entry
return { past: [...state.past, state.present].slice(-limit), present, future: [] }
```

Side effects live only in listener middleware (`store/listeners.ts`); components dispatch and read through named selectors. Node positions never go through React state: dragging a node or scrubbing a run moves the picture directly, so large structures stay smooth.

### Share links: compressed in the browser, checked on the way in

```
structure + positions + run
        │ toPayload()
        ▼
      JSON ──▶ deflate-raw (CompressionStream) ──▶ base64url ──▶ #v2.<data>
                                                                   │
  open a link: size limits ─▶ inflate (capped) ─▶ parse ─▶ check ◀─┘
                  │                │                │         │
               tooLarge        tooLarge         corrupt    invalid   → a reason, never a crash
```

```ts
// apps/web/src/features/share/codec.ts
export async function encodeShare(shared: Shared): Promise<string> {
  const deflated = streamOf(JSON.stringify(toPayload(shared))).pipeThrough(
    new CompressionStream('deflate-raw'),
  )
  return `${VERSION}.${toBase64Url(new Uint8Array(await new Response(deflated).arrayBuffer()))}`
}
```

The data sits after the `#`, so it never reaches a server. The browser does the compression, so no library ships for it. A link too long to share comfortably is offered as a JSON file instead, and the same format keeps a tab's structures through a reload in session storage.

### The build's own plugins

`apps/web/build` holds the Vite plugins that make the site static and fast:

| Plugin                     | What it does                                                                                              |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| `first-frame-plugin.ts`    | writes the first frame into `index.html`, per language                                                    |
| `route-heads.ts`, `seo.ts` | one `<head>` per route, the sitemap, `robots.txt` and a `<noscript>` summary                              |
| `highlight-plugin.ts`      | `import listing from './bfs.py?highlight'` gives highlighted lines as data: Shiki runs at build time only |
| `i18n-plugin.ts`           | compiles the message catalogs with Paraglide; Serbian Cyrillic is transliterated from Latin               |
| `fonts-plugin.ts`          | preloads the fonts on screen at the first paint                                                           |
| `pwa-plugin.ts`            | the service worker's precache list: the app offline, the large pictures cached only when first used       |
| `headers.ts`               | the security headers every page gets                                                                      |

The headers are strict for a static site: a Content-Security-Policy with no inline script except the theme's, allowed by its hash; Trusted Types; cross-origin isolation; and a Permissions-Policy that turns off the camera, microphone, location and payments.

### Design tokens

`packages/tokens` is the only source of colour, type, spacing and motion. It has three tiers, and components use only the top two:

```
1. primitives   OKLCH ramps: ink, violet, flame, amber, pink, green, red
      │
2. semantic     the light and dark themes, and the visualization's roles
      │         (node: current, frontier, done; edge: tree, visited, rejected …)
      ▼
3. scales       a Tailwind 4 theme: bg-surface-2, text-caption, shadow-flyout, h-commandbar
```

The theme removes Tailwind's stock palette and sizes, so `bg-blue-500` or `shadow-lg` produce no CSS at all, and every colour on screen comes from a named role. The palette, with each colour's swatch, is in `packages/tokens/PALETTE.md`.

### Generic hooks

`packages/hooks` holds React hooks with no app knowledge, each tested on its own: hotkeys, pointer drag, element size and resize observers, media queries, scroll spy, page metadata and storage. Storage, for example, never throws:

```ts
// packages/hooks/src/safe-storage.ts
export interface SafeStorage {
  get(key: string): string | null
  set(key: string, value: string): boolean // false when kept in memory only
  remove(key: string): void
  readonly persistent: boolean
}
```

When the browser refuses storage (private mode, blocked site data, a full quota), values live in memory for the session, and the app keeps working.

### Tests

```
unit and component   Vitest + Testing Library + fast-check     every package, 70% coverage floor
end to end           Playwright + axe, on the production build  desktop, phone, WebKit, iPhone
build checks         what a build may publish (no source maps, local paths or secrets),
                     class names against the tokens, per-route size and load budgets
```

## What's in this repository

Graphed is **partly closed source**. This repository holds its public part, published as a snapshot of each release so the code can be read.

```
apps/web/             the app
  build/              the build's own plugins: first frame, page heads and sitemap, translations,
                      code highlighting, fonts, the service worker and the security headers
  e2e/                Playwright tests: the flows across routes, on the production build
  messages/           the texts, in every language
  scripts/            screenshots, icons, start-up measurement
  src/
    app/              the shell: routes, layout, top bar and structure rail
    features/         one folder per feature: editor, run, learn, note, code, canvas, share,
                      palette, help, navigation and the landing page
    store/            Redux slices per structure, undo and redo, presets, the player, listeners
    routing/          every URL in one place, route loaders, page titles
    i18n/             locale detection and switching
    pwa/              the service worker's registration, the update notice, the install hint
    lib/              small shared helpers
packages/hooks/       generic React hooks: hotkeys, pointer drag, resize and element size,
                      media queries, safe storage, scroll spy, page metadata, …
packages/tokens/      the design tokens: OKLCH colour ramps, light and dark themes,
                      visualization roles, and a Tailwind 4 theme built from them
packages/config/      the shared TypeScript configurations and test coverage preset
scripts/              build checks (what a build may publish, class names, bundle sizes),
                      the release and deploy scripts, a served-site check
```

The rest stays private and is not published:

| Public, here                                                             | Closed, not published                                                   |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `apps/web`: the app shell, routes, state, features, texts and notes      | `packages/engine`: the structures, algorithms and step traces           |
| `packages/hooks`: generic React hooks                                    | `packages/ui`: the design system                                        |
| `packages/tokens`: the design tokens and themes                          | `packages/viz`: the canvas and visualization layer                      |
| `packages/config`, most of `scripts/`, the tooling and its configuration | the plans, architecture and decision records, and the development setup |

So this repository doesn't build on its own: the app imports the closed packages.

## Issues and security

**Issues are welcome**: bugs and ideas, through the issue templates. Pull requests can't be merged, because the snapshot is generated from the private source. To report a vulnerability, see [SECURITY.md](SECURITY.md).

Graphed is the successor of an older project of the same author, called structured.

## License

The files in this repository are [MIT](LICENSE) licensed. The closed packages and documents aren't part of this repository and aren't licensed for any use. That includes the engine, design system and visualization code inside the deployed site's bundle.
