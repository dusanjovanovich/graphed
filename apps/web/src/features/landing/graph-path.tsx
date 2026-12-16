import { useEffect, useRef, useState } from 'react'

import { useRafBatch } from '@graphed/hooks'
import { cn } from '@graphed/ui'
import { NodeSwatch } from '@graphed/viz'

import { CurrentRing } from './current-ring'
import { looks } from './looks'
import { NodeCard } from './node-card'
import { isSatellite, nodeState, STOPS, type NodeState } from './graph'

// design-allow: the disc column beside the content
const ROW = 'grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 md:gap-x-6'

// The same walk, read straight down: on a phone, and for readers who ask
// for less motion. The nodes sit on a spine, a satellite (Trees beside
// Graphs) a step to the side, and each disc takes its state from where the reader
// is (the last node whose top has passed 40% of the screen). No camera,
// no snapping, nothing animates.
export function GraphPath({ start, onStop }: { start: number; onStop: (stop: number) => void }) {
  const list = useRef<HTMLOListElement>(null)
  // where it opens (a link to a node, or the place kept from the 2D
  // layout), fixed at mount
  const [opening] = useState(start)
  const [at, setAt] = useState(opening)
  const measure = useRafBatch(() => {
    const items = [...(list.current?.children ?? [])]
    const line = window.innerHeight * 0.4
    const passed = items.findLastIndex((item) => item.getBoundingClientRect().top <= line)
    const stop = Math.max(0, passed)
    setAt(stop)
    onStop(stop)
  })
  useEffect(() => {
    if (opening > 0)
      document.getElementById(STOPS[opening] ?? '')?.scrollIntoView({ block: 'start' })
  }, [opening])
  useEffect(() => {
    measure()
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure, { passive: true })
    return () => {
      window.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [measure])

  return (
    <ol ref={list} className="mx-auto flex max-w-3xl flex-col px-4 pt-10 pb-16 md:px-8">
      {STOPS.map((id, i) => {
        const state = nodeState(id, at)
        return (
          <li key={id} className={ROW}>
            <SpineDisc state={state} satellite={isSatellite(id)} last={i === STOPS.length - 1} />
            <section
              id={id}
              aria-labelledby={`${id}-title`}
              className="flex min-w-0 scroll-mt-topbar flex-col gap-5 pb-16"
            >
              <NodeCard id={id} />
            </section>
          </li>
        )
      })}
    </ol>
  )
}

// A node's disc on the spine, and the spine down to the next node: one
// straight dashed line, as the world draws its edges. A side trip hangs off
// it on a short stub, smaller, the way it does in the world.
function SpineDisc({
  state,
  satellite,
  last,
}: {
  state: NodeState
  satellite: boolean
  last: boolean
}) {
  const disc = (
    <div className={cn('relative', satellite ? 'size-6' : 'size-12')}>
      {state === 'current' && <CurrentRing className="-inset-1.5" pulse />}
      <NodeSwatch look={looks[state]} className="size-full" />
    </div>
  )
  return (
    <div aria-hidden className="relative flex w-12 flex-col items-center">
      {satellite ? (
        <>
          {/* the spine goes on past the side trip */}
          <div className="absolute inset-y-0 left-1/2 -translate-x-px border-l-2 border-dashed border-edge" />
          <div className="relative flex h-12 w-full items-center">
            <div className="ml-6 w-3 border-t-2 border-dashed border-edge" />
            {disc}
          </div>
        </>
      ) : (
        <>
          {disc}
          {!last && <div className="flex-1 border-l-2 border-dashed border-edge" />}
        </>
      )}
    </div>
  )
}
