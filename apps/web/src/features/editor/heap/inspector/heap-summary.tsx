import { HEAP_LIMITS, type Arity, type HeapOrder } from '@graphed/engine'
import { PropertyList, SegmentedControl } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { aritySet, orderSet, selectHeapView } from '@/store/heap'

import { LimitHint } from '../../inspector/limit-hint'

const arities: readonly Arity[] = [2, 3, 4]

// The heap as a whole: its size, whether the array is in heap order, and
// its two properties, min or max and how many children each node has.
// Changing either keeps the array; the banner says if it breaks the order.
export function HeapSummary() {
  const view = useAppSelector(selectHeapView)
  const dispatch = useAppDispatch()
  const outOfOrder = view.violations().length
  return (
    <>
      <PropertyList
        items={[
          { term: m.heapInspector_items(), value: view.items().length },
          {
            term: m.heapInspector_order(),
            value: outOfOrder === 0 ? m.heapInspector_inOrder() : m.heapInspector_outOfOrder(),
          },
        ]}
      />
      {view.items().length >= HEAP_LIMITS.items && (
        <LimitHint>{m.heapInspector_full({ max: HEAP_LIMITS.items })}</LimitHint>
      )}
      <SegmentedControl<HeapOrder>
        label={m.heapInspector_kind()}
        value={view.order}
        onValueChange={(order) => dispatch(orderSet(order))}
        options={[
          { value: 'min', label: m.heapInspector_min() },
          { value: 'max', label: m.heapInspector_max() },
        ]}
      />
      <SegmentedControl<`${Arity}`>
        label={m.heapInspector_arity()}
        value={`${view.arity}`}
        onValueChange={(value) => dispatch(aritySet(arities.find((d) => `${d}` === value) ?? 2))}
        options={arities.map((d) => ({
          value: `${d}`,
          label: String(d),
          title: m.heapInspector_children({ count: d }),
        }))}
      />
    </>
  )
}
