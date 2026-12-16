import { SEG_AGGREGATES, SEG_LIMITS, type SegAggregate } from '@graphed/engine'
import { PropertyList, SegmentedControl, Stack, Text } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { aggregateSet, selectSegmentTreeView } from '@/store/segment-tree'

import { LimitHint } from '../../inspector/limit-hint'

const aggregateNames: Record<SegAggregate, () => string> = {
  sum: m.segmentTreeInspector_sum,
  min: m.segmentTreeInspector_min,
  max: m.segmentTreeInspector_max,
}

// The tree as a whole: how many values, what the root holds, and what
// every node holds of its range (sum, min or max), set here.
export function SegmentTreeSummary() {
  const view = useAppSelector(selectSegmentTreeView)
  const dispatch = useAppDispatch()
  return (
    <>
      <PropertyList
        items={[
          { term: m.segmentTreeInspector_values(), value: view.size },
          { term: m.segmentTreeInspector_root(), value: view.value('s1') },
        ]}
      />
      {view.size >= SEG_LIMITS.values && (
        <LimitHint>{m.segmentTreeInspector_full({ max: SEG_LIMITS.values })}</LimitHint>
      )}
      <Stack gap="1">
        {/* the group's name is its label; this shows it */}
        <Text as="p" size="caption" tone="muted" aria-hidden>
          {m.segmentTreeInspector_holds()}
        </Text>
        <SegmentedControl<SegAggregate>
          label={m.segmentTreeInspector_holds()}
          value={view.aggregate}
          onValueChange={(aggregate) => dispatch(aggregateSet(aggregate))}
          options={SEG_AGGREGATES.map((value) => ({ value, label: aggregateNames[value]() }))}
        />
      </Stack>
    </>
  )
}
