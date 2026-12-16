import type { CSSProperties } from 'react'
import { Mouse } from 'lucide-react'

import { cn } from '@graphed/ui'
import { NodeSwatch } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'

import { CurrentRing } from './current-ring'
import { isSatellite, STOPS } from './graph'
import { Hero } from './hero'
import { nodeLabel } from './node-label'
import { heroSize, OVERVIEW, openingTop, overviewOf } from './overview'
import { CARD_X, type Layout } from './world'

// The page as it opens on wide screens: the whole walk drawn small down the
// spine, "you are here" on its first dot, and the headline beside it. The
// first scroll dives into the first dot (`paintWorld` moves and fades both),
// and Escape or the panel come back here. The headline is the first node's
// section; the small world is a picture of the page (the panel is its
// navigation). `walked` hides the hint to scroll once the reader has moved.
export function Opening({ layout, walked }: { layout: Layout; walked: boolean }) {
  const dots = overviewOf(layout)
  const { height } = layout.stage
  const card = layout.cards.you.width
  const hero: CSSProperties = {
    left: layout.spine + CARD_X,
    top: openingTop(height),
    width: card,
  }
  const [first, last] = [dots[STOPS[0]], dots[STOPS.at(-1)!]]
  return (
    <>
      <div
        aria-hidden
        data-dive="overview"
        className="pointer-events-none absolute inset-0"
        style={{ transformOrigin: `${first.x}px ${first.y}px` }}
      >
        <div
          className="absolute border-l-2 border-dashed border-edge"
          style={{ left: first.x - 1, top: first.y, height: last.y - first.y }}
        />
        {STOPS.map((id) => {
          const p = dots[id]
          const satellite = isSatellite(id)
          const size = satellite ? OVERVIEW.satellite : OVERVIEW.dot
          const you = id === 'you'
          return (
            <div key={id}>
              {satellite && (
                <div
                  className="absolute border-t-2 border-dashed border-edge"
                  style={{ left: layout.spine, top: p.y - 1, width: OVERVIEW.stub }}
                />
              )}
              <div
                className="absolute"
                style={{ left: p.x - size / 2, top: p.y - size / 2, width: size, height: size }}
              >
                {you && <CurrentRing className="-inset-1.5" pulse />}
                <NodeSwatch look={you ? 'current' : 'idle'} className="size-full" />
              </div>
              <span
                data-dive="label"
                className={cn(
                  'absolute -translate-y-1/2 font-mono text-caption whitespace-nowrap',
                  you ? 'text-accent-flame' : 'text-muted-foreground',
                )}
                style={{ left: p.x + size / 2 + 10, top: p.y }}
              >
                {you ? m.landing_youAreHere() : nodeLabel(id)}
              </span>
            </div>
          )
        })}
      </div>
      <section
        id="you"
        aria-labelledby="you-title"
        data-dive="hero"
        className="absolute z-10"
        style={hero}
      >
        <Hero
          size={heroSize(`${card}px`, `${height * 0.09}px`)}
          after={<ScrollHint hidden={walked} />}
        />
      </section>
    </>
  )
}

// How to walk on: shown on the opening until the reader first moves, its
// place kept after (nothing below it moves when it goes).
function ScrollHint({ hidden }: { hidden: boolean }) {
  return (
    <p
      className={cn(
        'flex items-center gap-2 font-mono text-caption text-muted-foreground',
        'motion-safe:transition-opacity motion-safe:duration-(--duration-slow)',
        hidden && 'opacity-0',
      )}
    >
      <Mouse aria-hidden className="size-4" />
      {m.landing_scrollHint()}
    </p>
  )
}
