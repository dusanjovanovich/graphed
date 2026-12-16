import { describe, expect, it } from 'vitest'

import { isSatellite, STOPS } from './graph'
import {
  cameraAt,
  CARD_X,
  DISC,
  DOT,
  focus,
  follow,
  layoutWorld,
  PANEL_SPACE,
  route,
  roomFor,
  SATELLITE,
  SATELLITE_DOT,
  segments,
  type Layout,
} from './world'

// the stage (the screen below the 48 px header) on laptops to 4K, and every
// common width with every common height for the panel's room
const screens = [
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
  [3840, 2160],
].map(([width, height]) => ({ width: width!, height: height! - 48 }))
const widths = [1240, 1280, 1366, 1440, 1536, 1600, 1680, 1920, 2048, 2560, 3440, 3840]
const heights = [680, 720, 768, 800, 900, 1080, 1200, 1440, 1600, 2160]
const grid = widths.flatMap((width) => heights.map((height) => ({ width, height: height - 48 })))

// cards as tall as a paragraph, three points and a screenshot
const measured = {
  build: 470,
  graphs: 380,
  trees: 500,
  keys: 450,
  sets: 490,
  run: 470,
  learn: 520,
  cpp: 520,
  free: 400,
  next: 300,
  open: 180,
}

// where a node's dot (or the current one's disc) sits on the stage at a stop
function onStage(layout: Layout, id: (typeof STOPS)[number], stop: number) {
  const camera = cameraAt(layout, stop)
  const dot = layout.nodes[id]
  const size = isSatellite(id) ? SATELLITE_DOT : DOT
  return {
    left: dot.x - size / 2 - camera.x + layout.stage.width / 2,
    top: dot.y - size / 2 - camera.y + layout.stage.height / 2,
    size,
  }
}

describe('the landing world', () => {
  it.each(screens)('lays out at $width × $height: every card fits beside the spine', (stage) => {
    const layout = layoutWorld(stage, measured)
    const right = layout.spine + CARD_X + layout.cards.build.width
    expect(right).toBeLessThanOrEqual(stage.width - 24)
    // the screenshot (16:10, plus its frame bar) fits a card's height
    expect(layout.columns.media / 1.6 + 24).toBeLessThan(roomFor(stage.height))
  })

  it('gives the media more room from 1600 px', () => {
    const narrow = layoutWorld({ width: 1440, height: 852 })
    const wide = layoutWorld({ width: 1920, height: 1032 })
    expect(narrow.columns.media / narrow.cards.build.width).toBeLessThan(0.55)
    expect(wide.columns.media / wide.cards.build.width).toBeGreaterThan(0.58)
  })

  it.each(grid)('keeps every disc clear of the panel at $width × $height', (stage) => {
    const layout = layoutWorld(stage, measured)
    expect(layout.inset).toBe(PANEL_SPACE)
    // the spine's widest disc, the current one, starts right of the panel's room
    expect(layout.spine - DISC / 2).toBeGreaterThanOrEqual(PANEL_SPACE)
  })

  it.each(screens)(
    'walks straight down, the next stop whole on screen, at $width × $height',
    (stage) => {
      const layout = layoutWorld(stage, measured)
      const xs = STOPS.map((id) => focus(layout, id).x)
      const ys = STOPS.map((id) => focus(layout, id).y)
      expect(new Set(xs).size).toBe(1)
      // the last may hold level with the one before: its card is already in view
      for (let i = 1; i < ys.length - 1; i++) expect(ys[i]!).toBeGreaterThan(ys[i - 1]!)
      expect(ys.at(-1)!).toBeGreaterThanOrEqual(ys.at(-2)!)
      for (let i = 0; i < STOPS.length - 1; i++) {
        const next = onStage(layout, STOPS[i + 1]!, i)
        expect(next.top).toBeGreaterThanOrEqual(0)
        expect(next.top + next.size).toBeLessThanOrEqual(stage.height)
        // below the card being read
        const card = layout.cards[STOPS[i]!]
        const cardBottom = card.y + layout.heights[STOPS[i]!] - cameraAt(layout, i).y
        expect(next.top).toBeGreaterThan(cardBottom + stage.height / 2)
      }
    },
  )

  it('hangs a satellite on a stub right of the spine, its card in line with the rest', () => {
    const layout = layoutWorld(screens[2]!, measured)
    expect(layout.nodes.trees.x - layout.nodes.graphs.x).toBeGreaterThan(SATELLITE / 2)
    expect(layout.cards.trees.x).toBe(layout.cards.graphs.x)
    expect(layout.nodes.keys.x).toBe(layout.nodes.graphs.x)
    // down the spine, then across the stub: one square corner
    expect(route(layout, 'graphs', 'trees')).toHaveLength(3)
    expect(route(layout, 'graphs', 'keys')).toHaveLength(2)
  })

  it('makes each row as tall as its card, so big screens get no empty bands', () => {
    const layout = layoutWorld(screens.at(-1)!, measured)
    expect(layout.cards.graphs.y - layout.cards.build.y).toBe(470 + 24)
    // the first row holds only its disc: its words are the opening's
    expect(layout.cards.build.y - layout.cards.you.y).toBe(DISC + 24)
  })

  it('puts the camera on each node at its stop, and between them on the way', () => {
    const layout = layoutWorld(screens[2]!)
    STOPS.forEach((id, stop) => expect(cameraAt(layout, stop)).toEqual(focus(layout, id)))
    const [a, b] = [focus(layout, 'you'), focus(layout, 'build')]
    expect(cameraAt(layout, 0.5)).toEqual({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
    expect(cameraAt(layout, -1)).toEqual(a)
    expect(cameraAt(layout, 99)).toEqual(focus(layout, 'open'))
  })

  it.each(screens)(
    'ends low on the screen at $width × $height, the footer right after',
    (stage) => {
      const layout = layoutWorld(stage, measured)
      const [last, before] = [focus(layout, 'open'), focus(layout, 'next')]
      expect(last.y).toBeGreaterThanOrEqual(before.y)
      const bottom = layout.cards.open.y + measured.open - last.y + stage.height / 2
      expect(bottom).toBeLessThanOrEqual(stage.height - layout.margins.open + 0.001)
    },
  )

  it('glides toward the scroll position and arrives', () => {
    let shown = 0
    const seen = [shown]
    // a mouse wheel's step lands at once; the camera takes a few frames
    for (let frame = 0; frame < 60; frame++) seen.push((shown = follow(shown, 1, 16)))
    expect(seen[1]!).toBeGreaterThan(0)
    expect(seen[1]!).toBeLessThan(0.2)
    expect(shown).toBe(1)
    // a negative frame time (the frame began before the scroll) holds still
    expect(follow(0.3, 1, -5)).toBe(0.3)
    // each frame moves less than the one before: no overshoot, no jerk
    for (let i = 2; i < seen.length; i++)
      expect(seen[i]! - seen[i - 1]!).toBeLessThanOrEqual(seen[i - 1]! - seen[i - 2]! + 0.001)
  })
})

describe('segments', () => {
  it('dashes overlapping stretches of two routes in step', () => {
    const layout = layoutWorld(screens[2]!, measured)
    // Graphs→Trees and Graphs→Keys leave Graphs down the same stretch of spine
    const toTrees = segments(route(layout, 'graphs', 'trees'))[0]!
    const toKeys = segments(route(layout, 'graphs', 'keys'))[0]!
    expect(toTrees.from).toEqual(toKeys.from)
    expect(toTrees.offset).toBe(toKeys.offset)
  })

  it('draws each piece from its upper or left end, the pattern anchored to the world', () => {
    expect(
      segments([
        { x: 0, y: 40 },
        { x: 0, y: 0 },
        { x: 30, y: 0 },
      ]),
    ).toEqual([
      { from: { x: 0, y: 0 }, to: { x: 0, y: 40 }, offset: 0 },
      { from: { x: 0, y: 0 }, to: { x: 30, y: 0 }, offset: 0 },
    ])
    expect(
      segments([
        { x: 20, y: 5 },
        { x: 50, y: 5 },
      ])[0]!.offset,
    ).toBe(2)
  })
})
