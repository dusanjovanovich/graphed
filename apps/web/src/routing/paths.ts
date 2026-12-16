// Every URL the app has, built in one place. Components link with these,
// never with string literals, so a route can move without a hunt.

export type View = 'build' | 'run' | 'learn'

// The structures the app has, as their URL segment. A plain list, not the
// engine's registry: routing loads with the first page, the registry with
// the algorithms. A test keeps it equal to the engine's structures.
export const structureKinds = [
  'graph',
  'tree',
  'heap',
  'btree',
  'trie',
  'huffman',
  'union-find',
  'segment-tree',
] as const
export type StructureKind = (typeof structureKinds)[number]
// where links lead that don't belong to a structure (the landing page,
// a page not found)
export const defaultStructure: StructureKind = 'graph'

// The structure an address is under (/graph/run/bfs → graph), or null. The
// router matches the segment without regard to case, so this does too.
export function structureOf(pathname: string): StructureKind | null {
  const segment = pathname.split('/')[1]?.toLowerCase()
  return structureKinds.find((kind) => kind === segment) ?? null
}

// Every path names its structure: /graph/build, /graph/run/bfs.
export const paths = {
  home: () => '/',
  build: (kind: StructureKind) => `/${kind}/build`,
  run: (kind: StructureKind, algorithm?: string) =>
    `/${kind}/run${algorithm ? `/${algorithm}` : ''}`,
  learn: (kind: StructureKind, algorithm?: string) =>
    `/${kind}/learn${algorithm ? `/${algorithm}` : ''}`,
  // the structure built in C++, at an algorithm's section when given one
  learnCpp: (kind: StructureKind, algorithm?: string) =>
    `/${kind}/learn/${CPP_PAGE}${algorithm ? `#${algorithm}` : ''}`,
}

// Learn's page of the structure in C++ (/graph/learn/cpp): a segment no
// algorithm may have as its id (a test checks)
export const CPP_PAGE = 'cpp'

// whether an address is a structure's C++ page
export const isCppPage = (pathname: string) =>
  new RegExp(`^/[\\w-]+/learn/${CPP_PAGE}/?$`, 'i').test(pathname)

// The same view under another structure (/graph/run/bfs → /tree/run): the
// address a share link of that structure opens at. The algorithm is the
// old structure's, so it goes; an address under no structure stays.
export function pathUnder(pathname: string, kind: StructureKind): string {
  const at: string | null = structureOf(pathname)
  if (at === null || at === kind) return pathname
  const view = pathname.split('/')[2]
  if (isCppPage(pathname)) return paths.learnCpp(kind)
  return view === 'run' ? paths.run(kind) : view === 'learn' ? paths.learn(kind) : paths.build(kind)
}

// every view, in the order the app lists them
const views: readonly View[] = ['build', 'run', 'learn']

// A route's `handle`: the view it shows. Read back by useCurrentView, so
// the view always agrees with what the router matched.
export const viewHandle = (view: View) => ({ view })

export function viewOfHandle(handle: unknown): View | null {
  if (typeof handle !== 'object' || handle === null || !('view' in handle)) return null
  return views.find((view) => view === handle.view) ?? null
}
