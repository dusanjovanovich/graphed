import { createResource, FAILED, useResource } from '@/lib/resource'
import { structureKinds, type StructureKind } from '@/routing'

import type { CppImplementation, CppStarter } from './cpp-data'

type Source = () => Promise<{ default: CppImplementation }>

// Each structure's whole C++ implementation, from the engine (its headers
// and the manifest that says what each is for), highlighted by the build
// (`?cpp`). One chunk per structure (cpp-<kind>, vite.config.ts), loaded
// when its C++ page first shows. One entry per structure, so a new one
// doesn't compile without its own.
const sources: Record<StructureKind, Source> = {
  graph: () => import('@graphed/engine/implementations/graph/index.ts?cpp'),
  tree: () => import('@graphed/engine/implementations/tree/index.ts?cpp'),
  heap: () => import('@graphed/engine/implementations/heap/index.ts?cpp'),
  btree: () => import('@graphed/engine/implementations/btree/index.ts?cpp'),
  trie: () => import('@graphed/engine/implementations/trie/index.ts?cpp'),
  huffman: () => import('@graphed/engine/implementations/huffman/index.ts?cpp'),
  'union-find': () => import('@graphed/engine/implementations/union-find/index.ts?cpp'),
  'segment-tree': () => import('@graphed/engine/implementations/segment-tree/index.ts?cpp'),
}

const implementations = createResource(async (key) => {
  const kind = structureKinds.find((each) => each === key)
  if (!kind) throw new Error(`No C++ for ${key}`)
  return (await sources[kind]()).default
})

// read during render (the C++ page); the page's loader preloads it
export const useImplementation = (kind: StructureKind) => useResource(implementations, kind)
export const preloadImplementation = (kind: StructureKind) => implementations.preload(kind)
export const retryImplementation = (kind: StructureKind) => implementations.retry(kind)

// Each structure's starter, as plain text: its own small chunk, loaded
// once the C++ page shows (the route starts it without waiting), so the
// page's code doesn't wait on text that is only ever copied.
const starterSources: Record<StructureKind, () => Promise<{ default: readonly CppStarter[] }>> = {
  graph: () => import('@graphed/engine/implementations/graph/index.ts?starter'),
  tree: () => import('@graphed/engine/implementations/tree/index.ts?starter'),
  heap: () => import('@graphed/engine/implementations/heap/index.ts?starter'),
  btree: () => import('@graphed/engine/implementations/btree/index.ts?starter'),
  trie: () => import('@graphed/engine/implementations/trie/index.ts?starter'),
  huffman: () => import('@graphed/engine/implementations/huffman/index.ts?starter'),
  'union-find': () => import('@graphed/engine/implementations/union-find/index.ts?starter'),
  'segment-tree': () => import('@graphed/engine/implementations/segment-tree/index.ts?starter'),
}

// each loaded starter's text, ready to copy
const starterTexts = new Map<StructureKind, string>()
const starters = createResource(async (key) => {
  const kind = structureKinds.find((each) => each === key)
  if (!kind) throw new Error(`No C++ starter for ${key}`)
  const text = starterText((await starterSources[kind]()).default)
  starterTexts.set(kind, text)
  return text
})

export const preloadStarter = (kind: StructureKind) => starters.preload(kind)

// the starter's headers as one text to paste: when there are several,
// each under a line naming where it goes in the collection
// (starters/<topic>/<file>.h)
export const starterText = (parts: readonly CppStarter[]) =>
  parts.length === 1
    ? (parts[0]?.text ?? '')
    : parts.map(({ name, text }) => `// ---- starters/${name} ----\n${text}`).join('\n')

// The text the copy button copies: at once when the starter is there (the
// clipboard is written within the click, as Safari wants), or when it
// arrives if it is still on its way. Rejects if it couldn't load.
export function starterTextOf(kind: StructureKind): string | Promise<string> {
  return (
    starterTexts.get(kind) ??
    starters.preload(kind).then((text) => {
      if (text === FAILED) throw new Error(`The ${kind} starter didn't load`)
      return text
    })
  )
}
