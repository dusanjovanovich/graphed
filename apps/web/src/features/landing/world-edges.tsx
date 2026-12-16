import type { RefObject } from 'react'

import { EDGES, edgeStop, type NodeId } from './graph'
import { DASH, route, segments, type Layout } from './world'

const points = (layout: Layout, a: NodeId, b: NodeId) =>
  route(layout, a, b)
    .map((p) => `${p.x},${p.y}`)
    .join(' ')

// The graph's edges along their routes, drawn twice: idle underneath, and
// the walked part on top as a tree edge that fills in as the camera goes
// (pathLength 1, so the dash offset is the share not walked yet). Each edge
// shows only near the camera (`edgeShown`, by its stop). Inside the world's
// own layer, which moves it.
export function WorldEdges({
  layout,
  edges,
}: {
  layout: Layout
  edges: RefObject<Map<string, SVGElement>>
}) {
  const { width, height } = layout.world
  return (
    <svg aria-hidden width={width} height={height} className="absolute inset-0 overflow-visible">
      {EDGES.map(([a, b]) => {
        const key = `${a}-${b}`
        return (
          <g key={key} fill="none" data-fade="edge" data-stop={edgeStop([a, b])}>
            {segments(route(layout, a, b)).map(({ from, to, offset }) => (
              <line
                // a corner is the end of both pieces beside it: the two ends
                // together tell them apart
                key={`${from.x},${from.y} ${to.x},${to.y}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                className="stroke-edge"
                strokeWidth={3}
                strokeDasharray={DASH.join(' ')}
                strokeDashoffset={offset}
              />
            ))}
            <polyline
              ref={(line) => {
                if (!line) return undefined
                edges.current.set(key, line)
                return () => void edges.current.delete(key)
              }}
              data-edge={key}
              points={points(layout, a, b)}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1}
              className="stroke-edge-tree"
              strokeWidth={5}
            />
          </g>
        )
      })}
    </svg>
  )
}
