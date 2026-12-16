import { SegmentedControl, Text } from '@graphed/ui'
import { useAppDispatch, useAppSelector } from '@/store'
import { directedSet, selectGraph, weightedSet } from '@/store/document'
import { m } from '@/paraglide/messages.js'

import { SizeWarning } from './size-warning'

// Counts, the direction and weight switches and a warning for very large
// graphs.
export function GraphSummary() {
  const graph = useAppSelector(selectGraph)
  const dispatch = useAppDispatch()
  return (
    <>
      <Text as="p">
        {m.inspector_nodeCount({ count: graph.nodes.length })} ·{' '}
        {m.inspector_edgeCount({ count: graph.edges.length })}
      </Text>
      <SegmentedControl
        label={m.inspector_direction()}
        value={graph.directed ? 'directed' : 'undirected'}
        onValueChange={(value) => dispatch(directedSet(value === 'directed'))}
        options={[
          { value: 'undirected', label: m.inspector_undirected() },
          { value: 'directed', label: m.inspector_directed() },
        ]}
      />
      <SegmentedControl
        label={m.inspector_weights()}
        value={graph.weighted ? 'weighted' : 'unweighted'}
        onValueChange={(value) => dispatch(weightedSet(value === 'weighted'))}
        options={[
          { value: 'unweighted', label: m.inspector_unweighted() },
          { value: 'weighted', label: m.inspector_weighted() },
        ]}
      />
      <SizeWarning nodes={graph.nodes.length} edges={graph.edges.length} />
    </>
  )
}
