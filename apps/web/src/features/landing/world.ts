// The landing world laid out for the screen it's shown on: every stop on one
// vertical spine, a satellite on a short stub beside it, each node's card to
// the right, and the camera that only ever moves down it. Pure: positions,
// routes, and where the camera is at any point of the walk. The view
// (graph-world.tsx) paints this onto the DOM.

import type { Columns } from './card-columns.ts'
import { isSatellite, STOPS, type NodeId } from './graph.ts'

export interface Point {
  x: number
  y: number
}

export interface Size {
  width: number
  height: number
}

// the node being read: its disc on the spine, and a satellite's
export const DISC = 112
export const SATELLITE = 80
// every other node: a dot, so the column breathes around the one being read
export const DOT = 40
export const SATELLITE_DOT = 32
// how far right of the spine a satellite hangs
const STUB = 72
// a card's left edge, right of the spine (past a satellite's disc)
export const CARD_X = STUB + SATELLITE / 2 + 24
// the panel: shown from this stage width, with this much room kept for it
// on the left (its margin, its width and a gap)
export const PANEL_FROM = 1240
export const PANEL_SPACE = 216
// the spine's x in the world
const SPINE_X = DISC
// between a card's bottom and the next row's top
const GAP = 24
// what stays free below the next dot, and above a card at least
const EDGE = 16
const MIN_TOP = 24

interface Card extends Point {
  width: number
}

export interface Layout {
  stage: Size
  // room kept free on the left for the panel (0 when there is none)
  inset: number
  // the spine's x on the stage: the camera never moves sideways
  spine: number
  // where each node's edges meet it: a dot's centre
  nodes: Readonly<Record<NodeId, Point>>
  // each node's card: its top-left corner and width
  cards: Readonly<Record<NodeId, Card>>
  // the card's two columns: text and media (screenshot, log)
  columns: Columns
  // each card's height (measured, or a guess before that); `you` has none
  // in the world: its words are the opening's
  heights: Readonly<Record<NodeId, number>>
  // where each card's top sits below the stage's top when the camera is on it
  margins: Readonly<Record<NodeId, number>>
  world: Size
}

// a value for every node (a record the compiler checks is whole)
export function byNode<T>(value: (id: NodeId) => T): Record<NodeId, T> {
  return {
    you: value('you'),
    build: value('build'),
    graphs: value('graphs'),
    trees: value('trees'),
    keys: value('keys'),
    sets: value('sets'),
    run: value('run'),
    learn: value('learn'),
    cpp: value('cpp'),
    free: value('free'),
    next: value('next'),
    open: value('open'),
  }
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

// The card's width for a stage: as wide as the room right of the panel
// allows, less the spine and a margin each side. The first frame computes the
// same in CSS (build/first-frame.ts).
function columnOf(width: number) {
  const inset = width >= PANEL_FROM ? PANEL_SPACE : 0
  const room = width - inset
  const margin = clamp(room * 0.04, 24, 160)
  const card = clamp(room - DISC / 2 - CARD_X - 2 * margin, 760, 1360)
  const spine = inset + (room - (DISC / 2 + CARD_X + card)) / 2 + DISC / 2
  return { inset, card, spine }
}

// how far below a row's top its dot reaches at most (a satellite's, centred
// on its stub)
const DOT_REACH = SATELLITE / 2 + SATELLITE_DOT / 2
// the most a card can be for the next stop's dot to fit below it
export const roomFor = (stage: number) => stage - MIN_TOP - GAP - DOT_REACH - EDGE

// The graph laid out for a stage (the screen below the header) and the
// cards' measured heights: one row per stop, down the spine, each as tall as
// its card and a gap. A row's top is its card's top, and its disc's: a node
// on the spine hangs from there (the spine runs through it whatever its
// size), a satellite is centred on its stub. Cards are as
// wide as the screen allows, split into text and media (more media from
// 1600 px); each card and the next dot below it are centred on the stage,
// no lower than three tenths of it (a tall screen keeps them near its middle).
export function layoutWorld(stage: Size, measured: Partial<Record<NodeId, number>> = {}): Layout {
  const { width, height } = stage
  const { inset, card, spine } = columnOf(width)
  const gap = 48
  const text = Math.round((card - gap) * (width >= 1600 ? 0.38 : 0.44))
  const guess = Math.round(height / 2)
  const heights = byNode((id) => (id === 'you' ? 0 : (measured[id] ?? guess)))
  const below = GAP + DOT_REACH + EDGE
  const margins = byNode((id) =>
    Math.round(clamp((height - heights[id] - below) / 2, MIN_TOP, Math.max(MIN_TOP, height * 0.3))),
  )
  const tops: number[] = [0]
  for (const id of STOPS.slice(0, -1)) tops.push(tops.at(-1)! + Math.max(heights[id], DISC) + GAP)
  const top = (id: NodeId) => tops[STOPS.indexOf(id)]!
  const nodes = byNode((id) =>
    isSatellite(id)
      ? { x: SPINE_X + STUB, y: top(id) + SATELLITE / 2 }
      : { x: SPINE_X, y: top(id) + DOT / 2 },
  )
  const cards = byNode((id) => ({ x: SPINE_X + CARD_X, y: top(id), width: card }))
  return {
    stage,
    inset,
    spine,
    nodes,
    cards,
    columns: { text, media: card - gap - text, gap },
    heights,
    margins,
    world: { width: SPINE_X + CARD_X + card + DISC, height: tops.at(-1)! + height },
  }
}

// An edge's route: down the spine from the node it leaves, and for a
// satellite across its stub, with one square corner.
export function route(layout: Layout, a: NodeId, b: NodeId): readonly Point[] {
  const [from, to] = [layout.nodes[a], layout.nodes[b]]
  if (from.x === to.x) return [from, to]
  return [from, { x: from.x, y: to.y }, to]
}

// The dash pattern of an idle edge, and its period. Routes overlap (two
// edges leave a node down the same stretch of spine), so each straight piece
// of a route is drawn on its own, from its upper or left end, with the
// pattern anchored to the world: overlapping pieces then dash in step.
export const DASH = [10, 8] as const
const PERIOD = DASH[0] + DASH[1]

export interface Segment {
  from: Point
  to: Point
  offset: number
}

export function segments(path: readonly Point[]): Segment[] {
  return path.slice(1).flatMap((b, i) => {
    const a = path[i]!
    if (a.x === b.x && a.y === b.y) return []
    const [from, to] = a.x + a.y <= b.x + b.y ? [a, b] : [b, a]
    const start = from.x === to.x ? from.y : from.x
    return [{ from, to, offset: ((start % PERIOD) + PERIOD) % PERIOD }]
  })
}

// What the camera centres on for a node: the column at the spine's place,
// and the node's card at the top margin. The last node's card sits at the
// bottom instead (as low as the walk allows: never above the node before),
// so the footer that follows it comes right after, not after an empty screen.
export function focus(layout: Layout, id: NodeId): Point {
  const half = layout.stage.height / 2
  const x = SPINE_X - layout.spine + layout.stage.width / 2
  const top = layout.cards[id].y
  const y = top - layout.margins[id] + half
  const before = STOPS.at(-2)
  if (id !== STOPS.at(-1) || before === undefined) return { x, y }
  const low = top + layout.heights[id] + layout.margins[id] - half
  return { x, y: Math.max(low, focus(layout, before).y) }
}

// The camera's position for a place on the page, given in stops: 0 is the
// first node, 1 the second, 2.5 halfway from the third to the fourth. It
// moves straight down from node to node.
export function cameraAt(layout: Layout, stop: number): Point {
  const s = clamp(stop, 0, STOPS.length - 1)
  const from = Math.floor(s)
  const a = focus(layout, STOPS[from]!)
  if (from === STOPS.length - 1) return a
  const b = focus(layout, STOPS[from + 1]!)
  const t = s - from
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

// The camera's next position on its way to where the scroll is: it closes
// most of the gap within a few frames (`tau` ms), so a mouse wheel's big
// steps become one glide while a trackpad's small ones stay direct.
export function follow(shown: number, target: number, elapsed: number, tau = 120): number {
  // a frame's timestamp can predate the scroll that started the glide: never
  // step backwards
  const next = shown + (target - shown) * (1 - Math.exp(-Math.max(0, elapsed) / tau))
  return Math.abs(target - next) < 0.0005 ? target : next
}
