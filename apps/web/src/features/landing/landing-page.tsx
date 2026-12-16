import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Waypoints } from 'lucide-react'

import { useMediaQuery } from '@graphed/hooks'
import { Button, SkipLink } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { focusOn } from '@/lib/focus'
import { WORDMARK } from '@/lib/project'
import { defaultStructure, paths, useRouteMeta } from '@/routing'

import { GraphPath } from './graph-path'
import { GraphWorld } from './graph-world'
import { nodeLabel } from './node-label'
import { SiteFooter } from './site-footer'
import { STOPS } from './graph'

// travelled in 2D on wide screens with motion; read straight down otherwise
const SPATIAL = '(min-width: 64rem) and (prefers-reduced-motion: no-preference)'
// how much wider a window must grow to try the world again after a card
// was too tall for it (a wider card wraps shorter)
const WIDER = 160

// The landing page, as a graph: its sections are the nodes of a small
// graph (`world.ts`), met one by one as the reader scrolls, in the
// canvas's own look. On wide screens a camera travels the graph in 2D
// (GraphWorld); on phones and with reduced motion the same nodes sit on a
// spine (GraphPath). The header names the node being read, like the
// player's step. `controls` are the app's language and theme menus.
export function LandingPage({ controls }: { controls: ReactNode }) {
  useRouteMeta({ title: m.landing_title(), description: m.landing_heroLead() })
  const wide = useMediaQuery(SPATIAL)
  // a card too tall for the screen (a short window, large text): read the
  // page straight down instead, until the window has grown enough for it
  // (as tall as it was short, or wide enough to wrap the card shorter)
  const [tooTall, setTooTall] = useState(false)
  const fellBackAt = useRef({ width: 0, height: 0, short: 0 })
  const spatial = wide && !tooTall
  const fallBack = useCallback((short: number) => {
    fellBackAt.current = { width: window.innerWidth, height: window.innerHeight, short }
    setTooTall(true)
  }, [])
  useEffect(() => {
    const again = () => {
      const { width, height, short } = fellBackAt.current
      if (window.innerHeight >= height + short || window.innerWidth >= width + WIDER)
        setTooTall(false)
    }
    window.addEventListener('resize', again)
    return () => window.removeEventListener('resize', again)
  }, [])
  // the node being read; a link to one (/#learn) opens there, and the
  // address follows the walk, so a reload, a shared link or another
  // language keeps the place
  const [stop, setStop] = useState(() => linkedStop())
  useHashOf(stop)
  return (
    <div data-slot="landing" className="min-h-dvh bg-surface-1 text-foreground">
      {/* to the content without scrolling: the scroll is the walk */}
      <SkipLink onClick={skipToMain}>{m.route_skipToContent()}</SkipLink>
      <header className="sticky top-0 z-20 h-topbar bg-topbar text-topbar-foreground">
        <div className="flex h-topbar items-center gap-2 px-4 md:px-8">
          <Waypoints aria-hidden className="size-5 text-indicator" />
          <span className="font-heading text-subtitle font-semibold tracking-tight">
            {WORDMARK}
          </span>
          {/* where the reader is, like the player's step (the nodes have
              headings of their own) */}
          <span
            aria-hidden
            className="ml-4 font-mono text-caption text-muted-foreground max-sm:hidden"
          >
            {m.landing_progress({ index: String(stop + 1), total: String(STOPS.length) })} ·{' '}
            {nodeLabel(STOPS[stop] ?? 'you')}
          </span>
          <div className="ml-auto flex items-center gap-1">
            {controls}
            <Button asChild size="sm" className="ml-2">
              <Link to={paths.build(defaultStructure)}>{m.landing_openApp()}</Link>
            </Button>
          </div>
        </div>
        {/* the walk's progress (decoration), on the header's bottom edge, so
            the header stays the top bar's height */}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-indicator motion-safe:transition-transform motion-safe:duration-(--duration-fast)"
          style={{ transform: `scaleX(${stop / (STOPS.length - 1)})` }}
        />
      </header>
      <main id="main" tabIndex={-1} className="outline-none">
        {/* switching layouts keeps the node being read */}
        {spatial ? (
          <GraphWorld start={stop} onStop={setStop} onTooTall={fallBack} />
        ) : (
          <GraphPath start={stop} onStop={setStop} />
        )}
      </main>
      <SiteFooter controls={controls} />
    </div>
  )
}

// the stop a link's hash names (/#learn), or the first
function linkedStop(): number {
  if (typeof location === 'undefined') return 0
  const id = location.hash.slice(1)
  return Math.max(
    0,
    STOPS.findIndex((node) => node === id),
  )
}

// The address's hash follows the node being read (none on the first), a
// moment after the walk settles, replacing the entry: Back still leaves
// the page. A link followed within that moment has already changed the
// address, so the hash is left alone then.
function useHashOf(stop: number) {
  useEffect(() => {
    const path = location.pathname
    const timer = setTimeout(() => {
      const hash = stop > 0 ? `#${STOPS[stop]}` : ''
      if (location.pathname !== path || location.hash === hash) return
      history.replaceState(history.state, '', `${location.pathname}${location.search}${hash}`)
    }, 300)
    return () => clearTimeout(timer)
  }, [stop])
}

// The skip link's way to the content: focus without the browser's jump to
// #main, which would scroll the walk back to its start and add an entry.
function skipToMain(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault()
  focusOn(document.getElementById('main'))
}
