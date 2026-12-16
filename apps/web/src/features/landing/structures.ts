import {
  ArrowDownWideNarrow,
  ArrowUpDown,
  ArrowUpToLine,
  Binary,
  Combine,
  Footprints,
  GitBranch,
  Hash,
  Layers,
  Layers3,
  ListPlus,
  Merge,
  MousePointerClick,
  ListTree,
  Network,
  RefreshCw,
  Ruler,
  Route,
  Scale,
  Search,
  SlidersHorizontal,
  Split,
  TextSearch,
} from 'lucide-react'

import type { Screenshot } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import type { StructureKind } from '@/routing'

import type { Point } from './points'
import { structureShots } from './shots'

// What the landing page says about each structure: its button's name, a
// paragraph, three points, a screenshot and the way into its editor. One
// entry per structure the app has (a new one doesn't compile without its
// own), so a new structure adds its entry, its screenshot (the screenshots
// script's `structure-<kind>`) and its place in a family here, and the
// world's layout stays as it is. Functions, so texts follow the language.
export interface LandingStructure {
  label: () => string
  body: () => string
  points: () => readonly Point[]
  shot: Screenshot
  alt: () => string
  open: () => string
}

export const landingStructures: Record<StructureKind, LandingStructure> = {
  graph: {
    label: m.structures_graph,
    body: m.landing_structureGraphBody,
    points: () => [
      {
        icon: Footprints,
        term: m.landing_structureGraphTraverse(),
        body: m.landing_structureGraphTraverseBody(),
      },
      {
        icon: Route,
        term: m.landing_structureGraphPaths(),
        body: m.landing_structureGraphPathsBody(),
      },
      {
        icon: Network,
        term: m.landing_structureGraphSpan(),
        body: m.landing_structureGraphSpanBody(),
      },
    ],
    shot: structureShots.graph,
    alt: m.landing_structureGraphShot,
    open: m.landing_structureGraphOpen,
  },
  tree: {
    label: m.structures_tree,
    body: m.landing_structureTreeBody,
    points: () => [
      {
        icon: ListTree,
        term: m.landing_structureTreeTraverse(),
        body: m.landing_structureTreeTraverseBody(),
      },
      {
        icon: GitBranch,
        term: m.landing_structureTreeSearch(),
        body: m.landing_structureTreeSearchBody(),
      },
      {
        icon: Scale,
        term: m.landing_structureTreeBalance(),
        body: m.landing_structureTreeBalanceBody(),
      },
    ],
    shot: structureShots.tree,
    alt: m.landing_structureTreeShot,
    open: m.landing_structureTreeOpen,
  },
  heap: {
    label: m.structures_heap,
    body: m.landing_structureHeapBody,
    points: () => [
      {
        icon: ArrowUpDown,
        term: m.landing_structureHeapQueue(),
        body: m.landing_structureHeapQueueBody(),
      },
      {
        icon: Layers,
        term: m.landing_structureHeapBuild(),
        body: m.landing_structureHeapBuildBody(),
      },
      {
        icon: ArrowDownWideNarrow,
        term: m.landing_structureHeapSort(),
        body: m.landing_structureHeapSortBody(),
      },
    ],
    shot: structureShots.heap,
    alt: m.landing_structureHeapShot,
    open: m.landing_structureHeapOpen,
  },
  btree: {
    label: m.structures_bTree,
    body: m.landing_structureBtreeBody,
    points: () => [
      {
        icon: Split,
        term: m.landing_structureBtreeSplit(),
        body: m.landing_structureBtreeSplitBody(),
      },
      {
        icon: Merge,
        term: m.landing_structureBtreeMerge(),
        body: m.landing_structureBtreeMergeBody(),
      },
      {
        icon: SlidersHorizontal,
        term: m.landing_structureBtreeOrder(),
        body: m.landing_structureBtreeOrderBody(),
      },
    ],
    shot: structureShots.btree,
    alt: m.landing_structureBtreeShot,
    open: m.landing_structureBtreeOpen,
  },
  trie: {
    label: m.structures_trieLong,
    body: m.landing_structureTrieBody,
    points: () => [
      {
        icon: Search,
        term: m.landing_structureTrieSearch(),
        body: m.landing_structureTrieSearchBody(),
      },
      {
        icon: ListPlus,
        term: m.landing_structureTrieInsert(),
        body: m.landing_structureTrieInsertBody(),
      },
      {
        icon: TextSearch,
        term: m.landing_structureTriePrefix(),
        body: m.landing_structureTriePrefixBody(),
      },
    ],
    shot: structureShots.trie,
    alt: m.landing_structureTrieShot,
    open: m.landing_structureTrieOpen,
  },
  huffman: {
    label: m.structures_huffmanShort,
    body: m.landing_structureHuffmanBody,
    points: () => [
      {
        icon: Hash,
        term: m.landing_structureHuffmanCount(),
        body: m.landing_structureHuffmanCountBody(),
      },
      {
        icon: Combine,
        term: m.landing_structureHuffmanMerge(),
        body: m.landing_structureHuffmanMergeBody(),
      },
      {
        icon: Binary,
        term: m.landing_structureHuffmanCodes(),
        body: m.landing_structureHuffmanCodesBody(),
      },
    ],
    shot: structureShots.huffman,
    alt: m.landing_structureHuffmanShot,
    open: m.landing_structureHuffmanOpen,
  },
  'union-find': {
    label: m.structures_unionFind,
    body: m.landing_structureUnionFindBody,
    points: () => [
      {
        icon: Merge,
        term: m.landing_structureUnionFindUnion(),
        body: m.landing_structureUnionFindUnionBody(),
      },
      {
        icon: ArrowUpToLine,
        term: m.landing_structureUnionFindFind(),
        body: m.landing_structureUnionFindFindBody(),
      },
      {
        icon: MousePointerClick,
        term: m.landing_structureUnionFindJoin(),
        body: m.landing_structureUnionFindJoinBody(),
      },
    ],
    shot: structureShots['union-find'],
    alt: m.landing_structureUnionFindShot,
    open: m.landing_structureUnionFindOpen,
  },
  'segment-tree': {
    label: m.structures_segmentTree,
    body: m.landing_structureSegmentTreeBody,
    points: () => [
      {
        icon: Layers3,
        term: m.landing_structureSegmentTreeBuild(),
        body: m.landing_structureSegmentTreeBuildBody(),
      },
      {
        icon: Ruler,
        term: m.landing_structureSegmentTreeQuery(),
        body: m.landing_structureSegmentTreeQueryBody(),
      },
      {
        icon: RefreshCw,
        term: m.landing_structureSegmentTreeUpdate(),
        body: m.landing_structureSegmentTreeUpdateBody(),
      },
    ],
    shot: structureShots['segment-tree'],
    alt: m.landing_structureSegmentTreeShot,
    open: m.landing_structureSegmentTreeOpen,
  },
}

// The structures by family, a node of the world each: the order of their
// buttons, the first shown first. Every structure is in exactly one (a new
// one doesn't compile until it has a family).
export type FamilyId = 'graphs' | 'trees' | 'keys' | 'sets'

export const families = {
  graphs: ['graph'],
  trees: ['tree', 'heap'],
  keys: ['btree', 'trie', 'huffman'],
  sets: ['union-find', 'segment-tree'],
} as const satisfies Record<FamilyId, readonly StructureKind[]>

// a structure in no family: none (the landing tests check it's never)
export type UnplacedStructure = Exclude<StructureKind, (typeof families)[FamilyId][number]>
