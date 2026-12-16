import { m } from '@/paraglide/messages.js'
import type { StructureKind } from '@/routing'

// Each structure's C++ page: its heading (also the page's title) and the
// lead under it (also its description). Whole sentences per structure, so
// each language can decline the structure's name. One entry per structure,
// so a new one doesn't compile without its own.
interface CppTexts {
  title: () => string
  lead: () => string
}

const texts: Record<StructureKind, CppTexts> = {
  graph: { title: m.cpp_graphTitle, lead: m.cpp_graphLead },
  tree: { title: m.cpp_treeTitle, lead: m.cpp_treeLead },
  heap: { title: m.cpp_heapTitle, lead: m.cpp_heapLead },
  btree: { title: m.cpp_btreeTitle, lead: m.cpp_btreeLead },
  trie: { title: m.cpp_trieTitle, lead: m.cpp_trieLead },
  huffman: { title: m.cpp_huffmanTitle, lead: m.cpp_huffmanLead },
  'union-find': { title: m.cpp_unionFindTitle, lead: m.cpp_unionFindLead },
  'segment-tree': { title: m.cpp_segmentTreeTitle, lead: m.cpp_segmentTreeLead },
}

export const cppTexts = (kind: StructureKind): CppTexts => texts[kind]
