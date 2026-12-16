import { use } from 'react'

import { createResource, FAILED } from '@/lib/resource'
import { structureKinds, type StructureKind } from '@/routing'

import type { BuildParts } from './build-parts'
import { graphBuild } from './graph/parts'
import { registerStructureCommands } from './all-commands'

// Each structure's Build parts. The graph's come with the Build view (the
// app's first screen); another structure's load the first time its Build
// shows, so the graph's Build page doesn't carry every editor. One entry
// per structure, so a new one doesn't compile without its editor.
const sources: Record<StructureKind, BuildParts | (() => Promise<BuildParts>)> = {
  graph: graphBuild,
  tree: () => import('./tree/parts').then((parts) => parts.treeBuild),
  heap: () => import('./heap/parts').then((parts) => parts.heapBuild),
  btree: () => import('./btree/parts').then((parts) => parts.btreeBuild),
  trie: () => import('./trie/parts').then((parts) => parts.trieBuild),
  huffman: () => import('./huffman/parts').then((parts) => parts.huffmanBuild),
  'union-find': () => import('./union-find/parts').then((parts) => parts.unionFindBuild),
  'segment-tree': () => import('./segment-tree/parts').then((parts) => parts.segmentTreeBuild),
}

const loaded = createResource((key) => {
  const kind = structureKinds.find((k) => k === key) ?? 'graph'
  const source = sources[kind]
  return typeof source === 'function'
    ? source().then((parts) => {
        // its commands join the shortcuts, the palette and the sheet
        registerStructureCommands(kind, parts.commands)
        return parts
      })
    : Promise.resolve(source)
})

// The parts of the structure on screen, read during render: a structure
// whose parts load suspends the first time (the view it came from stays
// on screen, since navigations are transitions). A failed load throws to
// the route's error view, whose Try again loads it again.
export function useBuildParts(kind: StructureKind): BuildParts {
  const source = sources[kind]
  if (typeof source !== 'function') return source
  const parts = use(loaded.read(kind))
  if (parts === FAILED) {
    void loaded.retry(kind)
    throw new Error(`The ${kind} editor didn't load`)
  }
  return parts
}

// Loads a structure's Build parts without showing them, so its commands are
// registered for the palette and the shortcuts sheet on a page that isn't
// its Build (a Run or Learn page opened cold). Resolves when they are
// there, or when the load failed: the dialogs open either way.
export async function loadBuildCommands(kind: StructureKind): Promise<void> {
  if (typeof sources[kind] === 'function') await loaded.preload(kind)
}

// The Build route's loader for a structure whose parts load on their own:
// the navigation waits for them, so the view arrives whole. None for parts
// that come with the view (a loader would make even those wait a tick).
export function buildPartsLoader(kind: StructureKind): (() => Promise<unknown>) | undefined {
  return typeof sources[kind] === 'function' ? () => loaded.preload(kind) : undefined
}
