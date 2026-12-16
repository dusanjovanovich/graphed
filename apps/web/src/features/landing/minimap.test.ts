import { describe, expect, it } from 'vitest'

import { EDGES, isSatellite, STOPS } from './graph'
import { MINIMAP, MINIMAP_HEIGHT, minimapPath, minimapSpot } from './minimap'

describe('the minimap', () => {
  it('gives every stop its own row, discs well apart', () => {
    const spots = STOPS.map(minimapSpot)
    const gaps = spots
      .slice(1)
      .map((next, i) => next.y - next.size / 2 - (spots[i]!.y + spots[i]!.size / 2))
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(12)
    expect(spots.at(-1)!.y + MINIMAP.dot / 2).toBe(MINIMAP_HEIGHT)
  })

  it('puts the side trips to the right of the spine, their labels clear of it', () => {
    for (const id of STOPS) {
      const spot = minimapSpot(id)
      expect(spot.x > MINIMAP.dot / 2).toBe(isSatellite(id))
      expect(spot.label - (spot.x + spot.size / 2)).toBe(MINIMAP.gap)
    }
  })

  it('draws each edge from its start down the spine, and across a stub to a side trip', () => {
    expect(minimapPath(['you', 'build'])).toBe('M 6 12 V 26')
    // Graphs (row 2) to Trees (row 3, a satellite): down, then across
    expect(minimapPath(['graphs', 'trees'])).toBe('M 6 64 V 84 H 19')
    for (const edge of EDGES) expect(minimapPath(edge)).toMatch(/^M [\d.]+ [\d.]+ V/)
  })
})
