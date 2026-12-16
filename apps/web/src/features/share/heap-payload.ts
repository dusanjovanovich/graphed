import { heapSchema, type Heap } from '@graphed/engine'

import { isNumber, isRecord, isString } from './checks'

// A heap in a link: its order ('min' or 'max'), its arity and its array
// as [id, key] pairs. No positions: the tree is drawn from the array.
export interface HeapData {
  o: 'min' | 'max'
  d: number
  i: [id: string, key: number][]
}

const isItem = (row: unknown) =>
  Array.isArray(row) && row.length === 2 && isString(row[0]) && isNumber(row[1])

function isHeapData(data: unknown): data is HeapData {
  return (
    isRecord(data) &&
    (data['o'] === 'min' || data['o'] === 'max') &&
    isNumber(data['d']) &&
    Array.isArray(data['i']) &&
    data['i'].every(isItem)
  )
}

export const encodeHeap = (heap: Heap): HeapData => ({
  o: heap.order,
  d: heap.arity,
  i: heap.items.map((item) => [item.id, item.key]),
})

// Checks the shape, then the heap itself (ids, keys in range, an arity it
// allows). null when either fails.
export function decodeHeap(data: unknown): Heap | null {
  if (!isHeapData(data)) return null
  const heap = heapSchema.safeParse({
    kind: 'heap',
    order: data.o,
    arity: data.d,
    items: data.i.map(([id, key]) => ({ id, key })),
  })
  return heap.success ? heap.data : null
}
