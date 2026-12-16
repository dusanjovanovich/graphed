import type { ComponentType } from 'react'

import { kindParts } from '@/lib/kind-parts'
import type { StructureKind } from '@/routing'

import {
  btreeToViz,
  heapToViz,
  huffmanToViz,
  segmentTreeToViz,
  treeToViz,
  trieToViz,
  unionFindToViz,
} from '@/features/canvas'

import { GraphPicture } from './graph/thumbnail'
import { treePicture } from './tree-picture'

// Each structure's picture of the document, beside a note. The graph's comes
// with Learn; another structure's loads the first time its Learn shows (the
// route's loader waits for it). One entry per structure, so a new one
// doesn't compile without its own.
interface LearnParts {
  Picture: ComponentType
}

const sources: Record<StructureKind, LearnParts | (() => Promise<LearnParts>)> = {
  graph: { Picture: GraphPicture },
  tree: () =>
    import('@/store/tree').then((s) => ({ Picture: treePicture(s.selectTreeView, treeToViz) })),
  heap: () =>
    import('@/store/heap').then((s) => ({ Picture: treePicture(s.selectHeapView, heapToViz) })),
  btree: () =>
    import('@/store/btree').then((s) => ({ Picture: treePicture(s.selectBtreeView, btreeToViz) })),
  trie: () =>
    import('@/store/trie').then((s) => ({ Picture: treePicture(s.selectTrieView, trieToViz) })),
  // the tree built from the text, not its leaves
  huffman: () =>
    import('@/store/huffman').then((s) => ({
      Picture: treePicture(s.selectHuffmanTreeView, huffmanToViz),
    })),
  'union-find': () =>
    import('@/store/union-find').then((s) => ({
      Picture: treePicture(s.selectUnionFindView, unionFindToViz),
    })),
  'segment-tree': () =>
    import('@/store/segment-tree').then((s) => ({
      Picture: treePicture(s.selectSegmentTreeView, segmentTreeToViz),
    })),
}

const parts = kindParts(sources, 'Learn parts')

// a failed load is forgotten, so the next navigation tries again
export const loadLearnParts = parts.load

// the parts of the structure on screen, once the route has loaded them
export const learnParts: (kind: StructureKind) => LearnParts = parts.get
