import { m } from '@/paraglide/messages.js'
import type { StructureKind } from '@/routing'

// The texts that name a structure: its Build page's title, description
// and heading, and the Run page's description. One entry per structure,
// so a new one doesn't compile without its own.
export interface StructureTexts {
  buildTitle: () => string
  buildDescription: () => string
  buildHeading: () => string
  runDescription: (params: { algorithm: string }) => string
}

const texts: Record<StructureKind, StructureTexts> = {
  graph: {
    buildTitle: m.meta_graphBuild,
    buildDescription: m.meta_graphBuildDescription,
    buildHeading: m.view_graphBuildHeading,
    runDescription: m.meta_graphRunDescription,
  },
  tree: {
    buildTitle: m.meta_treeBuild,
    buildDescription: m.meta_treeBuildDescription,
    buildHeading: m.view_treeBuildHeading,
    runDescription: m.meta_treeRunDescription,
  },
  heap: {
    buildTitle: m.meta_heapBuild,
    buildDescription: m.meta_heapBuildDescription,
    buildHeading: m.view_heapBuildHeading,
    runDescription: m.meta_heapRunDescription,
  },
  btree: {
    buildTitle: m.meta_btreeBuild,
    buildDescription: m.meta_btreeBuildDescription,
    buildHeading: m.view_btreeBuildHeading,
    runDescription: m.meta_btreeRunDescription,
  },
  trie: {
    buildTitle: m.meta_trieBuild,
    buildDescription: m.meta_trieBuildDescription,
    buildHeading: m.view_trieBuildHeading,
    runDescription: m.meta_trieRunDescription,
  },
  huffman: {
    buildTitle: m.meta_huffmanBuild,
    buildDescription: m.meta_huffmanBuildDescription,
    buildHeading: m.view_huffmanBuildHeading,
    runDescription: m.meta_huffmanRunDescription,
  },
  'union-find': {
    buildTitle: m.meta_unionFindBuild,
    buildDescription: m.meta_unionFindBuildDescription,
    buildHeading: m.view_unionFindBuildHeading,
    runDescription: m.meta_unionFindRunDescription,
  },
  'segment-tree': {
    buildTitle: m.meta_segmentTreeBuild,
    buildDescription: m.meta_segmentTreeBuildDescription,
    buildHeading: m.view_segmentTreeBuildHeading,
    runDescription: m.meta_segmentTreeRunDescription,
  },
}

export const structureTexts = (kind: StructureKind): StructureTexts => texts[kind]
