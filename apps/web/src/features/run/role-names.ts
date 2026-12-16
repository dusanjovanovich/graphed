import type { EdgeLabelFn, LegendLabels, NodeLabelFn, NodeLook, VizTone } from '@graphed/viz'
import { edgeLabel } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'

const names: Record<string, () => string> = {
  current: m.role_current,
  frontier: m.role_frontier,
  visited: m.role_visited,
  done: m.role_done,
  tree: m.role_tree,
  active: m.role_active,
  rejected: m.role_rejected,
}

// where a role reads differently on an edge or a node
const edgeNames: Record<string, () => string> = {
  frontier: m.role_candidate,
  visited: m.role_used,
}
const nodeNames: Record<string, () => string> = { rejected: m.role_leftOut }

// A role in words; no role reads as the plain look of that element.
export function roleName(role: string | undefined, edge: boolean): string {
  const name =
    role === undefined ? undefined : ((edge ? edgeNames : nodeNames)[role] ?? names[role])
  if (name) return name()
  return edge ? m.role_idleEdge() : m.role_idleNode()
}

// Every role nodes and edges take anywhere in a trace.
export interface UsedRoles {
  nodes: ReadonlySet<string>
  edges: ReadonlySet<string>
  // the marks the structure's nodes carry (a red-black tree's colours, a
  // trie's word ends)
  tones?: readonly VizTone[] | undefined
}

const NONE: UsedRoles = { nodes: new Set(), edges: new Set() }

// The roles in the key, in the order it lists them, named as above; the
// plain look comes first and is always there.
const nodeRoles = ['current', 'frontier', 'visited', 'done', 'rejected'] as const
const edgeRoles = ['active', 'frontier', 'tree', 'visited', 'rejected'] as const

// Only the roles the trace uses, each in words.
function used(roles: readonly string[], seen: ReadonlySet<string>, edge: boolean) {
  return Object.fromEntries(
    roles.filter((role) => seen.has(role)).map((role) => [role, roleName(role, edge)]),
  )
}

// The canvas key, in the current language: the plain look of nodes and
// edges, then every other role only when the trace uses it.
export const legendLabels = ({ nodes, edges, tones }: UsedRoles = NONE): LegendLabels => ({
  nodes: { idle: m.role_idleNode(), ...used(nodeRoles, nodes, false) },
  edges: { idle: m.role_idleEdge(), ...used(edgeRoles, edges, true) },
  ...(tones && tones.length > 0
    ? { tones: Object.fromEntries(tones.map((tone) => [tone, toneNames[tone]()])) }
    : {}),
})

const toneNames: Record<VizTone, () => string> = {
  red: m.role_red,
  black: m.role_black,
  word: m.role_wordEnd,
}

// A node's name for the run: the canvas's own wording, then its role in
// the step ("Node A, Current"). A node with no role keeps its plain name.
export function withRole(nodeLabel: NodeLabelFn): NodeLabelFn {
  return (label, degree, tone, look: NodeLook) => {
    const name = nodeLabel(label, degree, tone, look)
    return look === 'idle' ? name : `${name}, ${roleName(look, false)}`
  }
}

// An edge's name for the run: its ends and weight, then its role in the
// step. An edge with no role keeps its plain name.
export const runEdgeLabel: EdgeLabelFn = (from, to, weight, look) => {
  const name = edgeLabel(from, to, weight, look)
  return look === 'idle' ? name : `${name}, ${roleName(look, true)}`
}
