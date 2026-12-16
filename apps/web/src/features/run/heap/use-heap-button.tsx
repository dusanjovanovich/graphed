import type { Heap } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { heapLoaded } from '@/store/heap'

import { pickResult } from '../pick-result'
import { ResultButton } from '../result-button'

const pick = pickResult<Heap>('heap', 'heap')

// On the last step of an insert, an extract or heapify: make the heap it
// ended with the one in Build (one undo brings the old one back), and go
// build on it. Heap sort ends with sorted keys, not a heap: nothing.
export function UseHeapButton({ result }: { result: unknown }) {
  return (
    <ResultButton
      result={result}
      pick={pick}
      load={heapLoaded}
      kind="heap"
      label={m.run_useThisHeap()}
    />
  )
}
