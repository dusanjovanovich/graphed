import { m } from '@/paraglide/messages.js'
import { directedSet, weightedSet } from '@/store/document'

import type { RunParts } from '../run-parts'
import { NodeField } from './option-fields'
import { GraphRunCanvas } from './run-canvas'

// The graph's Run parts.
export const graphRun: RunParts = {
  texts: { openBuild: m.run_openBuild, example: m.run_useExample, blocked: m.state_blocked },
  Canvas: GraphRunCanvas,
  widgets: { node: NodeField },
  fixes: {
    graph_requires_weighted: { label: m.run_fixWeighted, action: () => weightedSet(true) },
    graph_requires_directed: { label: m.run_fixDirected, action: () => directedSet(true) },
    graph_requires_undirected: { label: m.run_fixUndirected, action: () => directedSet(false) },
  },
}
