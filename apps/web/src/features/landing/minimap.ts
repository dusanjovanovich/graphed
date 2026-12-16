// The corner panel's map: the walk's graph drawn small, the way the world
// draws it large (one spine, the side trips on short stubs to its right),
// with room around every disc. Pure: where each disc sits in the map, and
// the path each edge takes there.

import { isSatellite, STOPS, type NodeId } from './graph.ts'

// a row per stop, its disc's size, a side trip's, and how far a stub reaches
export const MINIMAP = { row: 26, dot: 12, satellite: 10, stub: 18, gap: 8 }

// a disc's centre in the map, and where its label starts
export interface MinimapSpot {
  x: number
  y: number
  size: number
  label: number
}

const spine = MINIMAP.dot / 2

export function minimapSpot(id: NodeId): MinimapSpot {
  const satellite = isSatellite(id)
  const x = spine + (satellite ? MINIMAP.stub : 0)
  const size = satellite ? MINIMAP.satellite : MINIMAP.dot
  return {
    x,
    y: STOPS.indexOf(id) * MINIMAP.row + MINIMAP.dot / 2,
    size,
    label: x + size / 2 + MINIMAP.gap,
  }
}

// the map's height: the last row's disc, whole
export const MINIMAP_HEIGHT = (STOPS.length - 1) * MINIMAP.row + MINIMAP.dot

// An edge's path in the map: down the spine from its start's row, and for a
// side trip, across its stub to the satellite's disc. Each ends at the edge
// of its discs, so a path never runs under one.
export function minimapPath([from, to]: readonly [NodeId, NodeId]): string {
  const a = minimapSpot(from)
  const b = minimapSpot(to)
  const start = a.y + a.size / 2
  if (!isSatellite(to)) return `M ${spine} ${start} V ${b.y - b.size / 2}`
  return `M ${spine} ${start} V ${b.y} H ${b.x - b.size / 2}`
}
