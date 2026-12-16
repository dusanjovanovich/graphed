import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { Provider } from 'react-redux'
import { createMemoryRouter, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'

import { routes } from '@/app/routes'
import { LocaleProvider } from '@/i18n'
import { ThemeProvider, TooltipProvider } from '@graphed/ui'
import { CanvasProvider } from '@graphed/viz'
import {
  graphPresets,
  type BinaryTree,
  type Btree,
  type Graph,
  type Heap,
  type Huffman,
  type SegmentTree,
  type Trie,
  type UfForest,
} from '@graphed/engine'
import { createSafeStorage } from '@graphed/hooks'
import { makeStore } from '@/store'
import { starterBtree } from '@/store/btree'
import { starterHeap } from '@/store/heap'
import { starterHuffman } from '@/store/huffman'
import { starterSegmentTree } from '@/store/segment-tree'
import { starterTrie } from '@/store/trie'
import { starterUnionFind } from '@/store/union-find'
import { starterTree } from '@/store/tree'

// The routes with the shell, Build and the landing page already loaded, so
// a test can query the page as soon as it renders. Run and Learn stay
// lazy, as in the app, so loading them is tested too.
const STAY_LAZY = new Set(['run/:algorithm?', 'learn/:algorithm?'])
async function loaded(list: readonly RouteObject[]): Promise<RouteObject[]> {
  return Promise.all(
    list.map(async (route): Promise<RouteObject> => {
      const children = route.children && (await loaded(route.children))
      if (typeof route.lazy !== 'function' || STAY_LAZY.has(route.path ?? '')) {
        return { ...route, ...(children && { children }) } as RouteObject
      }
      const { lazy, ...rest } = route
      return { ...rest, ...(await lazy()), ...(children && { children }) } as RouteObject
    }),
  )
}
const testRoutes = await loaded(routes)

// The small tree (7 nodes, A–G): what app tests start from, so their
// expectations stay readable. The app itself starts from the large one.
const testGraph = (): Graph => graphPresets.find((p) => p.id === 'tree')!.build()

// The whole app at `path` (default /build) with a fresh store, a memory
// router and a layout that never animates, in StrictMode like main.tsx.
// It starts from `graph` (the small tree by default), `tree` (a small
// search tree by default), and every other structure's starter.
export function renderApp(
  path = '/graph/build',
  {
    graph = testGraph(),
    tree = starterTree(),
    heap = starterHeap(),
    btree = starterBtree(),
    trie = starterTrie(),
    huffman = starterHuffman(),
    'union-find': unionFind = starterUnionFind(),
    'segment-tree': segmentTree = starterSegmentTree(),
  }: {
    graph?: Graph
    tree?: BinaryTree
    heap?: Heap
    btree?: Btree
    trie?: Trie
    huffman?: Huffman
    'union-find'?: UfForest
    'segment-tree'?: SegmentTree
  } = {},
) {
  // in-memory storage, so tests never share persisted preferences
  const store = makeStore({
    storage: createSafeStorage(() => undefined),
    preloadedState: {
      document: {
        graph: { past: [], present: graph, future: [] },
        tree: { past: [], present: tree, future: [] },
        heap: { past: [], present: heap, future: [] },
        btree: { past: [], present: btree, future: [] },
        trie: { past: [], present: trie, future: [] },
        huffman: { past: [], present: huffman, future: [] },
        'union-find': { past: [], present: unionFind, future: [] },
        'segment-tree': { past: [], present: segmentTree, future: [] },
      },
    },
  })
  const user = userEvent.setup()
  const router = createMemoryRouter(testRoutes, { initialEntries: [path] })
  const utils = render(
    <StrictMode>
      <Provider store={store}>
        <ThemeProvider>
          <TooltipProvider>
            <CanvasProvider animate={false}>
              <LocaleProvider>
                <RouterProvider router={router} />
              </LocaleProvider>
            </CanvasProvider>
          </TooltipProvider>
        </ThemeProvider>
      </Provider>
    </StrictMode>,
  )
  return { store, user, router, ...utils }
}
