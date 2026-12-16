import { graphSchema, type Graph } from '@graphed/engine'
import type { Point } from '@graphed/viz'

import { isNumber, isRecord, isString } from './checks'

// A graph in a link: compact (short keys, rows as tuples), with each node's
// rounded position.
export interface GraphData {
  d: boolean
  w: boolean
  n: [id: string, label: string, x: number, y: number][]
  e: ([id: string, source: string, target: string] | [string, string, string, number])[]
}

// Positions from outside stay within this range, so fit and zoom stay usable.
const MAX_COORD = 100_000
const inRange = (v: unknown) => isNumber(v) && Math.abs(v) <= MAX_COORD

const isNode = (row: unknown) =>
  Array.isArray(row) &&
  row.length === 4 &&
  isString(row[0]) &&
  isString(row[1]) &&
  inRange(row[2]) &&
  inRange(row[3])

const isEdge = (row: unknown) =>
  Array.isArray(row) &&
  (row.length === 3 || (row.length === 4 && isNumber(row[3]))) &&
  row.slice(0, 3).every(isString)

function isGraphData(data: unknown): data is GraphData {
  if (!isRecord(data)) return false
  const { d, w, n, e } = data
  return (
    typeof d === 'boolean' &&
    typeof w === 'boolean' &&
    Array.isArray(n) &&
    n.every(isNode) &&
    Array.isArray(e) &&
    e.every(isEdge)
  )
}

export function encodeGraph(graph: Graph, positions: ReadonlyMap<string, Point>): GraphData {
  const at = (id: string) => positions.get(id) ?? { x: 0, y: 0 }
  return {
    d: graph.directed,
    w: graph.weighted,
    n: graph.nodes.map((n) => [n.id, n.label, Math.round(at(n.id).x), Math.round(at(n.id).y)]),
    e: graph.edges.map((e) =>
      e.weight === undefined ? [e.id, e.source, e.target] : [e.id, e.source, e.target, e.weight],
    ),
  }
}

// Checks the shape, then the graph itself (unique ids and labels, edges
// between existing nodes). null when either fails.
export function decodeGraph(
  data: unknown,
): { structure: Graph; positions: ReadonlyMap<string, Point> } | null {
  if (!isGraphData(data)) return null
  const graph = graphSchema.safeParse({
    kind: 'graph',
    directed: data.d,
    weighted: data.w,
    nodes: data.n.map(([id, label]) => ({ id, label })),
    edges: data.e.map(([id, source, target, weight]) =>
      weight === undefined ? { id, source, target } : { id, source, target, weight },
    ),
  })
  if (!graph.success) return null
  return {
    structure: graph.data,
    positions: new Map(data.n.map(([id, , x, y]) => [id, { x, y }])),
  }
}
