import { useEffect, useLayoutEffect, useState } from 'react'

import { useTheme } from '@graphed/ui'

import { nodeState, STOPS } from './graph'
import { Opening } from './opening'
import { shots, structureShots } from './shots'
import { families } from './structures'
import { useCamera } from './use-camera'
import { WalkPanel } from './walk-panel'
import { WorldEdges } from './world-edges'
import { WorldNode } from './world-node'
import { roomFor } from './world'

// one stop of the walk takes one screen of scrolling (below the top bar)
const STEP = 'calc(100svh - var(--spacing-topbar))'

// The landing page as a graph you travel: it opens on the whole walk drawn
// small beside the headline (`Opening`), and scrolling dives into the first
// node and moves a camera down one column of nodes and their cards
// (`world.ts`, laid out for the screen) on a stage that stays on screen
// (`useCamera`). The world only ever moves by transform; the stage clips
// without being a scroll container, so nothing (find in page, a screen
// reader) can scroll it out from under the camera. The panel in the corner
// is the walk's queue and the page's navigation. `onTooTall` says a card
// can't fit the screen with the next stop below it (a short window, large
// text): the page then reads straight down instead.
export function GraphWorld({
  start,
  onStop,
  onTooTall,
}: {
  start: number
  onStop: (stop: number) => void
  // how much taller the stage would need to be
  onTooTall: (short: number) => void
}) {
  const { track, stage, world, edges, layout, at, scrollTo } = useCamera(onStop, start)
  const room = roomFor(layout.stage.height)
  const short = Math.max(0, ...STOPS.map((id) => layout.heights[id] - room))
  const tooTall = layout.stage.width > 0 && short > 0
  // before the first paint, so the clipped world never shows
  useLayoutEffect(() => {
    if (tooTall) onTooTall(short)
  }, [tooTall, short, onTooTall])
  usePreloadedShots(layout.columns.media)
  // the hint to scroll leaves once the reader has moved, for good
  const [walked, setWalked] = useState(start > 0)
  if (at > 0 && !walked) setWalked(true)
  return (
    <div ref={track} className="relative" style={{ height: `calc(${STOPS.length} * ${STEP})` }}>
      <div ref={stage} className="sticky top-topbar overflow-clip bg-dots" style={{ height: STEP }}>
        {/* first, so it comes first in the reading and Tab order */}
        <WalkPanel at={at} shown={layout.inset > 0} onGo={scrollTo} />
        <Opening layout={layout} walked={walked} />
        <div
          ref={world}
          className="absolute top-0 left-0 will-change-transform"
          style={{ width: layout.world.width, height: layout.world.height }}
        >
          <WorldEdges layout={layout} edges={edges} />
          {STOPS.map((id, stop) => (
            <WorldNode
              key={id}
              id={id}
              layout={layout}
              state={nodeState(id, at)}
              next={stop === at + 1}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

// what the world shows at once: the views' shots, and each family's first
const preloaded = [
  ...Object.values(shots),
  ...Object.values(families).map((kinds) => structureShots[kinds[0]]),
]

// The screenshots for the theme on screen, at the size the cards show them
// (`width`, the media column), fetched and decoded while the reader is
// still on the first node, so none pops in mid-glide. Those are the views'
// and each family's first structure; again for the other theme when the
// reader switches.
function usePreloadedShots(width: number) {
  const { theme } = useTheme()
  useEffect(() => {
    const timer = setTimeout(() => {
      for (const shot of preloaded) {
        const image = new Image()
        if (shot.small) {
          image.sizes = `${width}px`
          image.srcset = `${shot.small[theme]} ${shot.small.width}w, ${shot[theme]} ${shot.width}w`
        }
        image.src = shot[theme]
        void image.decode().catch(() => {})
      }
    }, 800)
    return () => clearTimeout(timer)
  }, [width, theme])
}
