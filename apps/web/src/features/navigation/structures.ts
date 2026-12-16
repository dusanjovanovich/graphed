import {
  Binary,
  Brackets,
  GitMerge,
  ListTree,
  Network,
  Rows3,
  Triangle,
  Waypoints,
  type LucideIcon,
} from 'lucide-react'

import { m } from '@/paraglide/messages.js'
import type { StructureKind } from '@/routing'

// The structures the app has, in the rail's order, with the icon and the
// short name it shows. One entry per structure.
export const liveStructures = (): readonly {
  kind: StructureKind
  icon: LucideIcon
  label: string
}[] => [
  { kind: 'graph', icon: Waypoints, label: m.structures_graph() },
  { kind: 'tree', icon: Network, label: m.structures_tree() },
  { kind: 'heap', icon: Triangle, label: m.structures_heap() },
  { kind: 'btree', icon: Rows3, label: m.structures_bTree() },
  { kind: 'trie', icon: ListTree, label: m.structures_trie() },
  { kind: 'huffman', icon: Binary, label: m.structures_huffmanShort() },
  // the rail's 56px fit short names
  { kind: 'union-find', icon: GitMerge, label: m.structures_unionFindShort() },
  { kind: 'segment-tree', icon: Brackets, label: m.structures_segmentTreeShort() },
]
