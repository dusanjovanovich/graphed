import type { StructureKind } from '@/routing'
import { m } from '@/paraglide/messages.js'

interface Gesture {
  term: string
  value: string
}

// the graph's gestures: it is edited on its canvas
const graphGestures = (weighted: boolean): Gesture[] => [
  { term: m.gesture_addNode(), value: m.gesture_addNode_does() },
  { term: m.gesture_drawEdge(), value: m.gesture_drawEdge_does() },
  { term: m.gesture_move(), value: m.gesture_move_does() },
  { term: m.gesture_rename(), value: m.gesture_rename_does() },
  ...(weighted ? [{ term: m.gesture_weight(), value: m.gesture_weight_does() }] : []),
  { term: m.gesture_pan(), value: m.gesture_pan_does() },
  { term: m.gesture_menu(), value: m.gesture_menu_does() },
]

// The mouse and touch gestures, which have no visible buttons: what to do,
// and what it does, for the structure on screen (none for a structure that
// is edited by its buttons and slots alone). Listed in the shortcuts sheet.
export function gestures(structure: StructureKind, weighted: boolean): Gesture[] {
  switch (structure) {
    case 'graph':
      return graphGestures(weighted)
    case 'tree':
      return [{ term: m.gesture_rename(), value: m.gesture_editKey_does() }]
    case 'heap':
      return [
        { term: m.gesture_rename(), value: m.gesture_editKey_does() },
        { term: m.gesture_editValue(), value: m.gesture_editValue_does() },
      ]
    case 'segment-tree':
      return [{ term: m.gesture_editValue(), value: m.gesture_editValue_does() }]
    case 'union-find':
      return [{ term: m.gesture_joinSets(), value: m.gesture_joinSets_does() }]
    case 'btree':
    case 'huffman':
    case 'trie':
      return []
  }
}
