import { fitsLabel, GRAPH_LIMITS, type Graph, type NodeId } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'

// Why a new label can't be used, or null if it can. Mirrors relabel(),
// which silently ignores invalid labels.
export function labelError(graph: Graph, id: NodeId, label: string): string | null {
  const trimmed = label.trim()
  if (!trimmed) return m.inspector_labelEmpty()
  if (!fitsLabel(trimmed)) return m.inspector_labelTooLong({ max: GRAPH_LIMITS.label })
  if (graph.nodes.some((n) => n.label === trimmed && n.id !== id)) return m.inspector_labelTaken()
  return null
}
