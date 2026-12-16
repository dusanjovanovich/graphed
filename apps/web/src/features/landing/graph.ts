// The landing page as a graph: twelve nodes, the edges between them, and the
// breadth-first walk a reader takes through them as they scroll. Pure: what
// each node looks like at a place on the walk, and what the walk's queue
// holds there.

// The graph's edges. A node's edges are listed in the order the walk
// enqueues their ends, so the satellite (a side trip that leads nowhere
// further) comes before the node the walk goes on to.
export const EDGES: readonly (readonly [NodeId, NodeId])[] = [
  ['you', 'build'],
  ['build', 'graphs'],
  ['graphs', 'trees'],
  ['graphs', 'keys'],
  ['keys', 'sets'],
  ['keys', 'run'],
  ['run', 'learn'],
  ['learn', 'cpp'],
  ['learn', 'free'],
  ['free', 'next'],
  ['next', 'open'],
]

// The order the reader meets the nodes in, one stop of the camera each: the
// order a breadth-first search from `you` dequeues them.
export const STOPS = [
  'you',
  'build',
  'graphs',
  'trees',
  'keys',
  'sets',
  'run',
  'learn',
  'cpp',
  'free',
  'next',
  'open',
] as const

export type NodeId = (typeof STOPS)[number]

export const isNode = (id: string): id is NodeId => STOPS.some((node) => node === id)

// Side trips: they hang off the walk's spine on a short stub beside the node
// they branch from (Trees beside Graphs, Sets beside Keys, C++ beside Learn)
const SATELLITES: ReadonlySet<NodeId> = new Set(['trees', 'sets', 'cpp'])
export const isSatellite = (id: NodeId) => SATELLITES.has(id)

// the nodes a node's edges lead to
export const childrenOf = (id: NodeId): NodeId[] =>
  EDGES.filter(([a]) => a === id).map(([, b]) => b)

// a place on the walk, kept between the first stop and the last
export const clampStop = (stop: number) => Math.min(STOPS.length - 1, Math.max(0, stop))

export type NodeState = 'unseen' | 'frontier' | 'current' | 'done'

// A node's look at a place on the page, as on the canvas when a BFS runs:
// the one the camera is at is current, those dequeued before it are done,
// those waiting in the queue are the frontier, the rest unseen.
export function nodeState(id: NodeId, stop: number): NodeState {
  const at = Math.round(clampStop(stop))
  const index = STOPS.indexOf(id)
  if (index === at) return 'current'
  if (index < at) return 'done'
  return queueAt(at).queue.includes(id) ? 'frontier' : 'unseen'
}

// The walk's queue at a stop: the node just dequeued, the ones it enqueued,
// and everything waiting, front first.
export function queueAt(stop: number): { current: NodeId; added: NodeId[]; queue: NodeId[] } {
  const at = Math.round(clampStop(stop))
  const visited = STOPS.slice(0, at + 1)
  const seen = new Set([...visited, ...visited.flatMap(childrenOf)])
  return {
    current: STOPS[at]!,
    added: childrenOf(STOPS[at]!),
    queue: STOPS.slice(at + 1).filter((id) => seen.has(id)),
  }
}

// the stop an edge leads to (where it's walked)
export const edgeStop = ([, b]: readonly [NodeId, NodeId]) => STOPS.indexOf(b)

// How much of an edge has been walked (0–1): the edge that leads to a stop
// fills while the camera travels there from the stop before.
export function edgeDrawn(edge: readonly [NodeId, NodeId], stop: number): number {
  const known = EDGES.some(([a, b]) => a === edge[0] && b === edge[1])
  const step = known ? edgeStop(edge) : -1
  return step < 1 ? 0 : Math.min(1, Math.max(0, clampStop(stop) - (step - 1)))
}
