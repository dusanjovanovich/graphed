// The opening: the whole world drawn small down the spine, the headline
// beside it, and the dive from there into the first node as the reader
// starts to scroll. Pure: where the small world's dots sit on the stage, and
// how each part looks at a place between the opening and the first stop.

import { isSatellite, STOPS, type NodeId } from './graph.ts'
import { byNode, cameraAt, clamp, DISC, type Layout, type Point } from './world.ts'

// the small world's dots, a satellite's stub, and the room kept below it
export const OVERVIEW = { dot: 20, satellite: 14, stub: 24, bottom: 40 }

// The opening's top, where the headline and the first dot start: a tenth of
// the stage, within limits. The first frame says the same in CSS.
export const openingTop = (stage: number) => clamp(stage * 0.1, 24, 160)

// The small world on the stage: one dot per stop down the spine, evenly
// spaced from the opening's top to the stage's bottom, a satellite on its
// stub. Each point is a dot's centre.
export function overviewOf(layout: Layout): Readonly<Record<NodeId, Point>> {
  const { height } = layout.stage
  const top = openingTop(height)
  const step = (height - top - OVERVIEW.bottom - OVERVIEW.dot) / (STOPS.length - 1)
  return byNode((id) => ({
    x: layout.spine + (isSatellite(id) ? OVERVIEW.stub : 0),
    y: top + OVERVIEW.dot / 2 + STOPS.indexOf(id) * step,
  }))
}

// How large the headline is: the display size, but never so large that it
// takes more than three lines of `width`, or more than a tenth of the
// screen's height (`height`, a CSS length): `perLine` is the width of a line
// in ems it takes for the longest language. The first frame sizes it the same.
export const heroSize = (width: string, height: string, perLine = 10.5) =>
  `min(var(--text-display-1), ${height}, calc(${width} / ${perLine}))`

// the headline on the spine: three lines of its column at most
export const SPINE_HERO = heroSize('(min(100vw, 48rem) - 6rem)', '9svh', 9.5)

// an easing that starts and ends gently
const ease = (t: number) => t * t * (3 - 2 * t)
const share = (value: number, from: number, to: number) => clamp((value - from) / (to - from), 0, 1)

export interface Dive {
  // the small world: moved and grown around the first dot, and fading
  overview: { x: number; y: number; scale: number; opacity: number }
  // its labels, gone first (grown, they would only blur over the cards)
  labels: number
  // the headline: fading as it rises
  hero: { y: number; opacity: number }
  // the world at reading scale, and the panel, fading in
  world: number
  panel: number
}

// The dive at a place on the walk (0 the opening, 1 the first stop and
// after): the small world grows around the first dot until it is a disc's
// size and follows the world's own first disc up the screen, so the camera
// seems to fall into it, while the headline leaves and the world fades in.
// The panel comes in with the world: on the opening, the small world is the
// page's picture.
export function diveAt(layout: Layout, stop: number): Dive {
  const t = clamp(stop, 0, 1)
  const e = ease(t)
  const from = overviewOf(layout).you
  const camera = cameraAt(layout, t)
  // the world's first disc on the stage, where the camera is
  const to = {
    x: layout.spine,
    y: layout.cards.you.y + DISC / 2 - camera.y + layout.stage.height / 2,
  }
  return {
    overview: {
      x: (to.x - from.x) * e,
      y: (to.y - from.y) * e,
      scale: 1 + (DISC / OVERVIEW.dot - 1) * e,
      opacity: 1 - share(t, 0, 0.4),
    },
    labels: 1 - share(t, 0, 0.12),
    hero: { y: -64 * e, opacity: 1 - share(t, 0, 0.3) },
    world: share(t, 0.15, 0.6),
    panel: share(t, 0.25, 0.75),
  }
}

// How visible a stop's card is: whole on its stop, gone most of the way to
// the next, so the card before never shows behind the one being read.
export const cardShown = (index: number, stop: number) =>
  clamp(1 - Math.abs(stop - index) * 1.25, 0, 1)

// How visible a stop's dot is: the one being read and the next whole, the
// one after that fading in on the way. Behind, the one just passed stays
// while it is whole on screen (`room`: how far its top is below the
// screen's top, in dots; a short card brings it into view, and the edge
// into the stop being read starts at it), fading as it nears the edge, so
// no dot is ever cut by it; any other dot behind is gone.
export function dotShown(index: number, stop: number, room = 0): number {
  const ahead = index - stop
  if (ahead >= 0) return clamp(2 - ahead, 0, 1)
  return Math.max(clamp(1 + ahead, 0, 1), Math.min(clamp(2 + ahead, 0, 1), clamp(room, 0, 1)))
}

// How visible the edge into a stop is: from the stop before it (the way
// ahead) to its own, gone a stop either side.
export const edgeShown = (into: number, stop: number) =>
  clamp(1.5 - Math.abs(stop - into + 0.5), 0, 1)
