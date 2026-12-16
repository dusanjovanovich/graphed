import { isEdgeId, isNodeId } from '@graphed/engine'
import { Text } from '@graphed/ui'
import { useAppSelector } from '@/store'
import { selectGraphView } from '@/store/document'
import { selectSelection } from '@/store/editor'
import { m } from '@/paraglide/messages.js'

import { EdgeDetails } from './edge-details'
import { ManyDetails } from './many-details'
import { NodeDetails } from './node-details'

// Details of whatever is selected: one node, one edge, or a count.
export function SelectionDetails() {
  const selection = useAppSelector(selectSelection)
  const view = useAppSelector(selectGraphView)
  const only = selection.length === 1 ? selection[0] : undefined

  if (selection.length === 0) {
    return (
      <Text as="p" tone="muted">
        {m.inspector_nothingSelected()}
      </Text>
    )
  }
  if (selection.length > 1) return <ManyDetails count={selection.length} />
  if (isNodeId(only)) {
    // remount when the label changes elsewhere (e.g. renamed on the canvas)
    return <NodeDetails key={`${only}:${view.label(only)}`} id={only} />
  }
  if (isEdgeId(only)) return <EdgeDetails id={only} />
  return null
}
