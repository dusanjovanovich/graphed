import type { MouseEvent } from 'react'
import { Minimize2 } from 'lucide-react'

import { Button, cn, Heading } from '@graphed/ui'
import { NodeSwatch } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'

import { CurrentRing } from './current-ring'
import { EDGES, edgeDrawn, nodeState, queueAt, STOPS, type NodeState } from './graph'
import { looks } from './looks'
import { MINIMAP, MINIMAP_HEIGHT, minimapPath, minimapSpot } from './minimap'
import { nodeLabel } from './node-label'

// a label's look for its node's state: the one being read stands out, the
// queued ones are plain, the rest muted
const label: Record<NodeState, string> = {
  current: 'font-semibold text-foreground',
  frontier: 'text-foreground',
  done: 'text-muted-foreground',
  unseen: 'text-muted-foreground',
}

// What the walk just did at a stop, in the State tab's words: the node
// dequeued, and the ones it enqueued.
function caption(at: number): string {
  const { current, added, queue } = queueAt(at)
  const node = nodeLabel(current)
  const [first, second] = added.map(nodeLabel)
  if (first === undefined)
    return queue.length === 0 ? m.landing_queueEnd({ node }) : m.landing_queueLeaf({ node })
  if (second === undefined) return m.landing_queueOne({ node, next: first })
  return m.landing_queueTwo({ node, first, second })
}

// The walk in the corner, as the world draws it but small: the spine of
// discs with the side trips on their stubs, the walked edges filled in, the
// one being read ringed. Under it, the breadth-first queue as it stands,
// front first, and what the last step did; and a way back to the whole
// page. Each disc is a link to its node; a click glides there instead of
// jumping. It is the page's navigation, so screen readers get the stops in
// the order they are walked.
export function WalkPanel({
  at,
  shown,
  onGo,
}: {
  at: number
  // whether the stage has room for it beside the column
  shown: boolean
  onGo: (stop: number) => void
}) {
  if (!shown) return null
  // a plain click glides there; one asking for a new tab or window keeps
  // the link's own behaviour
  const go = (stop: number) => (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    onGo(stop)
  }
  const { queue } = queueAt(at)
  return (
    <nav
      aria-label={m.landing_mapLabel()}
      // it fades in with the world (`paintWorld`), and shows whenever it has
      // focus (a link just clicked keeps it on the opening)
      data-dive="panel"
      className="absolute top-4 left-4 z-10 flex w-44 flex-col gap-4 border border-border-subtle bg-surface-1 p-3 focus-within:pointer-events-auto! focus-within:opacity-100!"
    >
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-2">
        <Heading level={2} eyebrow>
          {m.landing_queueTitle()}
        </Heading>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={m.landing_overview()}
          title={`${m.landing_overview()} (Esc)`}
          // not `disabled`: a focused button that turned disabled would drop
          // the focus, and the panel with it
          aria-disabled={at === 0}
          onClick={() => at !== 0 && onGo(0)}
        >
          <Minimize2 aria-hidden />
        </Button>
      </div>
      <MiniGraph at={at} go={go} />
      <div className="flex flex-col gap-2">
        <p className="flex min-h-12 flex-wrap content-start items-center gap-1 font-mono text-caption text-muted-foreground">
          <span>{m.landing_queueWaiting()}</span>
          {queue.length === 0 && <span>{m.landing_queueNone()}</span>}
          {queue.map((id) => (
            <span
              key={id}
              className="border border-dashed border-node-frontier px-1 text-foreground"
            >
              {nodeLabel(id)}
            </span>
          ))}
        </p>
        <p className="min-h-16 text-caption text-muted-foreground">{caption(at)}</p>
      </div>
    </nav>
  )
}

// The graph itself: idle edges dashed, the walked part drawn over them as a
// tree edge (it fills as the walk passes, like the world's), and a link per
// stop with its disc and name.
function MiniGraph({ at, go }: { at: number; go: (stop: number) => (event: MouseEvent) => void }) {
  return (
    <div className="relative" style={{ height: MINIMAP_HEIGHT }}>
      <svg aria-hidden className="absolute inset-0 size-full overflow-visible" fill="none">
        {EDGES.map((edge) => (
          <g key={edge.join('-')}>
            <path
              d={minimapPath(edge)}
              className="stroke-edge"
              strokeWidth={1.5}
              strokeDasharray="3 3"
            />
            <path
              d={minimapPath(edge)}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - edgeDrawn(edge, at)}
              className="stroke-edge-tree transition-[stroke-dashoffset] duration-(--duration-slow)"
              strokeWidth={2}
            />
          </g>
        ))}
      </svg>
      <ol>
        {STOPS.map((id, stop) => {
          const state = nodeState(id, at)
          const spot = minimapSpot(id)
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                onClick={go(stop)}
                aria-current={state === 'current' ? 'step' : undefined}
                className={cn(
                  'absolute flex h-6 -translate-y-1/2 items-center pr-1 font-mono text-caption whitespace-nowrap focus-ring hover:text-foreground',
                  label[state],
                )}
                style={{ left: spot.x - spot.size / 2, top: spot.y, gap: MINIMAP.gap }}
              >
                <span className="relative shrink-0" style={{ width: spot.size, height: spot.size }}>
                  {state === 'current' && <CurrentRing className="-inset-1" />}
                  <NodeSwatch look={looks[state]} className="size-full" />
                </span>
                {nodeLabel(id)}
              </a>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
