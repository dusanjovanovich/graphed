import { GRAPH_LIMITS } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'

import { LimitHint } from '../../inspector/limit-hint'

// Past this many nodes a graph gets hard to read (and to follow in a trace).
const SOFT_NODE_CAP = 100

// A graph at the hard limit (GRAPH_LIMITS) can't grow, which is why adding
// does nothing; past the soft cap it's only hard to read.
export function SizeWarning({
  nodes,
  edges,
  max = SOFT_NODE_CAP,
}: {
  nodes: number
  edges: number
  max?: number | undefined
}) {
  if (nodes >= GRAPH_LIMITS.nodes || edges >= GRAPH_LIMITS.edges)
    return (
      <LimitHint>
        {m.inspector_atLimit({ nodes: GRAPH_LIMITS.nodes, edges: GRAPH_LIMITS.edges })}
      </LimitHint>
    )
  if (nodes <= max) return null
  return <LimitHint>{m.inspector_tooBig({ max })}</LimitHint>
}
