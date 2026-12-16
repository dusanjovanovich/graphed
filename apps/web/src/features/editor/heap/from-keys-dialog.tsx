import { MAX_KEYS, parseKeys, setHeapKeys } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { heapLoaded, selectHeap } from '@/store/heap'

import { FromListDialog } from '../from-list-dialog'

// A new array from typed keys, in the order typed (not put in heap order:
// Heapify does that), keeping the heap's order and arity. It replaces the
// current array, undoably. Opened by From keys (K).
export function HeapFromKeysDialog() {
  const heap = useAppSelector(selectHeap)
  return (
    <FromListDialog
      texts={{
        title: m.heapFromKeys_title(),
        description: m.heapFromKeys_description(),
        label: m.treeFromKeys_label(),
        placeholder: '6 2 9 1 7 3 8',
        cancel: m.treeFromKeys_cancel(),
        submit: m.heapFromKeys_build(),
      }}
      parse={parseKeys}
      invalid={() => m.treeFromKeys_invalid({ max: MAX_KEYS })}
      load={(keys) => heapLoaded(setHeapKeys(heap, keys))}
    />
  )
}
