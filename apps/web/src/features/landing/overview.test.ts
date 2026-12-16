import { describe, expect, it } from 'vitest'

import { STOPS } from './graph'
import { cardShown, diveAt, dotShown, edgeShown, OVERVIEW, overviewOf } from './overview'
import { DISC, layoutWorld } from './world'

const stage = { width: 1440, height: 852 }

describe('the opening', () => {
  it('draws the whole walk small down the spine, inside the stage', () => {
    const layout = layoutWorld(stage)
    const dots = overviewOf(layout)
    const ys = STOPS.map((id) => dots[id].y)
    const steps = ys.slice(1).map((y, i) => y - ys[i]!)
    for (const step of steps) expect(step).toBeCloseTo(steps[0]!)
    expect(dots.you.x).toBe(layout.spine)
    expect(dots.trees.x).toBe(layout.spine + OVERVIEW.stub)
    expect(ys[0]! - OVERVIEW.dot / 2).toBeGreaterThanOrEqual(24)
    expect(ys.at(-1)! + OVERVIEW.dot / 2).toBeLessThanOrEqual(stage.height - OVERVIEW.bottom + 1)
  })

  it('dives into the first dot: it grows to a disc and the world fades in', () => {
    const layout = layoutWorld(stage)
    const start = diveAt(layout, 0)
    expect(start.overview).toEqual({ x: 0, y: 0, scale: 1, opacity: 1 })
    expect(start.hero.opacity).toBe(1)
    expect(start.world).toBe(0)
    expect(start.panel).toBe(0)
    const end = diveAt(layout, 1)
    expect(end.overview.scale).toBeCloseTo(DISC / OVERVIEW.dot)
    expect(end.overview.opacity).toBe(0)
    expect(end.labels).toBe(0)
    expect(end.hero.opacity).toBe(0)
    expect(end.world).toBe(1)
    expect(end.panel).toBe(1)
    // past the first stop nothing of the opening comes back
    expect(diveAt(layout, 5)).toEqual(end)
  })

  it('shows the card being read and fades the others, so none peeks in', () => {
    expect(cardShown(3, 3)).toBe(1)
    expect(cardShown(2, 3)).toBe(0)
    expect(cardShown(4, 3)).toBe(0)
    expect(cardShown(3, 3.5)).toBeGreaterThan(0)
  })

  it('shows the dot being read and the next, none behind or further ahead', () => {
    expect(dotShown(3, 3)).toBe(1)
    expect(dotShown(4, 3)).toBe(1)
    expect(dotShown(5, 3)).toBe(0)
    expect(dotShown(2, 3)).toBe(0)
    // the one just passed stays while it is whole on screen, fading at the edge
    expect(dotShown(2, 3, 2)).toBe(1)
    expect(dotShown(2, 3, 0.5)).toBe(0.5)
    expect(dotShown(2, 3, -1)).toBe(0)
    // and any further back is gone, on screen or not
    expect(dotShown(1, 3, 2)).toBe(0)
    // an edge shows from the stop before it to its own
    expect(edgeShown(4, 3)).toBe(1)
    expect(edgeShown(4, 4)).toBe(1)
    expect(edgeShown(4, 2)).toBe(0)
    expect(edgeShown(4, 5)).toBe(0)
  })
})
