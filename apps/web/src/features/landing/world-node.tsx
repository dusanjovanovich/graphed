import type { CSSProperties } from 'react'

import { cn } from '@graphed/ui'
import { NodeSwatch } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'

import { CurrentRing } from './current-ring'
import { isSatellite, STOPS, type NodeId, type NodeState } from './graph'
import { looks } from './looks'
import { NodeCard } from './node-card'
import { marksUpNext, nodeLabel } from './node-label'
import { DISC, DOT, SATELLITE, SATELLITE_DOT, type Layout } from './world'

const onFill = (state: NodeState) => state === 'current' || state === 'done'
const EASE = 'motion-safe:transition motion-safe:duration-(--duration-slow) ease-standard'

// One node: its disc in the canvas look for its state, and its card beside
// it. The node being read is a full disc, ringed (so it differs from those
// done by shape, not only color), its label inside; any other is a dot with
// its name beside it, the next one also marked "next". A node on the spine
// hangs from its row's top, a satellite is centred on its stub. Dots and
// cards fade with distance from the camera (`paintWorld`); `you` has no
// card here, its words are the opening's.
export function WorldNode({
  id,
  layout,
  state,
  next,
}: {
  id: NodeId
  layout: Layout
  state: NodeState
  next: boolean
}) {
  const card = layout.cards[id]
  const stop = STOPS.indexOf(id)
  return (
    <>
      <NodeDisc id={id} layout={layout} state={state} next={next} />
      {id !== 'you' && (
        <section
          id={id}
          aria-labelledby={`${id}-title`}
          data-fade="card"
          data-stop={stop}
          className="absolute"
          style={{ left: card.x, top: card.y, width: card.width }}
        >
          <NodeCard id={id} columns={layout.columns} current={state === 'current'} />
        </section>
      )}
    </>
  )
}

function NodeDisc({
  id,
  layout,
  state,
  next,
}: {
  id: NodeId
  layout: Layout
  state: NodeState
  next: boolean
}) {
  const satellite = isSatellite(id)
  const [big, small] = satellite ? [SATELLITE, SATELLITE_DOT] : [DISC, DOT]
  const p = layout.nodes[id]
  const current = state === 'current'
  const box: CSSProperties = {
    left: p.x - big / 2,
    top: layout.cards[id].y,
    width: big,
    height: big,
  }
  return (
    <div
      aria-hidden
      data-node={id}
      data-state={state}
      data-fade="dot"
      data-stop={STOPS.indexOf(id)}
      className="absolute"
      style={box}
    >
      <div
        className={cn('relative size-full', EASE)}
        style={{
          transform: current ? 'none' : `scale(${small / big})`,
          transformOrigin: satellite ? '50% 50%' : '50% 0',
        }}
      >
        {/* the first node is current only on the opening, where the small world's dot pulses */}
        {current && (
          <CurrentRing className={satellite ? '-inset-2' : '-inset-3'} pulse={id !== 'you'} />
        )}
        <NodeSwatch look={looks[state]} className="size-full" />
        <span
          className={cn(
            'absolute inset-0 flex items-center justify-center font-heading font-semibold',
            insideSize(nodeLabel(id), satellite),
            onFill(state) ? 'text-node-on-role' : 'text-node-foreground',
            EASE,
            !current && 'opacity-0',
          )}
        >
          {nodeLabel(id)}
        </span>
      </div>
      <DotLabel
        id={id}
        shown={!current}
        next={next}
        left={big / 2 + small / 2 + 10}
        top={satellite ? big / 2 : small / 2}
      />
    </div>
  )
}

// A dot's name beside it (its centre: on top on the spine, in the middle for
// a satellite); hidden on the full disc, whose label is inside. The one
// ahead is marked "next" by a small tag above its name, which fades in and
// out without moving the name. A long name is cut short before it reaches
// the card beside it.
function DotLabel({
  id,
  shown,
  next,
  left,
  top,
}: {
  id: NodeId
  shown: boolean
  next: boolean
  left: number
  top: number
}) {
  return (
    <span
      className={cn(
        'absolute -translate-y-1/2 font-mono text-caption',
        next ? 'text-foreground' : 'text-muted-foreground',
        EASE,
        !shown && 'opacity-0',
      )}
      style={{ left, top }}
    >
      <span className="block max-w-44 truncate">{nodeLabel(id)}</span>
      <span
        aria-hidden
        className={cn(
          'absolute bottom-full left-0 text-micro whitespace-nowrap text-accent-amber',
          EASE,
          !marksUpNext(id, next) && 'opacity-0',
        )}
      >
        {m.landing_upNext()}
      </span>
    </span>
  )
}

// The type size of the label inside the current disc: a step smaller for a
// long name ("Schlüssel", "Pokretanje"), so it stays inside the circle.
function insideSize(label: string, satellite: boolean): string {
  if (satellite) return label.length > 7 ? 'text-caption' : 'text-label'
  return label.length > 8 ? 'text-label' : 'text-subtitle'
}
