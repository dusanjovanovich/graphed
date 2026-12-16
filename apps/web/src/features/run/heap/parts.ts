import { m } from '@/paraglide/messages.js'
import { heapifiedNow } from '@/store/heap'

import type { RunParts } from '../run-parts'
import { KeysField } from '../tree/keys-field'
import { CountField } from './count-field'
import { HeapRunCanvas } from './run-canvas'
import { UseHeapButton } from './use-heap-button'

// The heap's Run parts. An array out of heap order is one click from a
// heap (Heapify); an empty one needs Build or an example.
export const heapRun: RunParts = {
  texts: {
    openBuild: m.run_openBuildHeap,
    example: m.run_useExampleHeap,
    blocked: m.state_blockedHeap,
  },
  Canvas: HeapRunCanvas,
  widgets: { keys: KeysField, count: CountField },
  fixes: {
    heap_requires_heap: { label: m.run_fixHeap, action: () => heapifiedNow() },
  },
  ResultAction: UseHeapButton,
}
