import { useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'

import { useElementSize } from '@graphed/hooks'

import { clampStop } from './graph'
import { paintWorld, type Surface } from './paint'
import { useAim } from './use-aim'
import { useCardHeights } from './use-card-heights'
import { useStopKeys } from './use-stop-keys'
import { follow, layoutWorld } from './world'

type Ref<T> = RefObject<T | null>

// where the scroll says the camera should be, in stops: one screen each
function scrolledTo(track: Ref<HTMLElement>, stage: Ref<HTMLElement>): number {
  const [t, s] = [track.current, stage.current]
  if (!t || !s || s.clientHeight === 0) return 0
  return clampStop((s.getBoundingClientRect().top - t.getBoundingClientRect().top) / s.clientHeight)
}

// The page's scroll position for a stop: where the stage, stuck under the
// header, is that many screens into the track. From the track's place on
// the page and the stage's sticky offset, neither of which moves with the
// scroll (a stuck element's offsetTop does).
function stopTop(track: Ref<HTMLElement>, stage: Ref<HTMLElement>, stop: number): number | null {
  const [t, s] = [track.current, stage.current]
  if (!t || !s) return null
  const stuckAt = Number.parseFloat(getComputedStyle(s).top) || 0
  const top = window.scrollY + t.getBoundingClientRect().top - stuckAt
  return Math.max(0, top + clampStop(stop) * s.clientHeight)
}

// Whether the walk fills the screen, not the footer below it (a track not
// laid out yet counts as the walk)
function onWalk(track: Ref<HTMLElement>): boolean {
  const rect = track.current?.getBoundingClientRect()
  return !rect || rect.height === 0 || rect.bottom > window.innerHeight / 2
}

// The camera over the landing world. The page's scroll sets where it
// should be (one screen per stop); it follows there with a little damping
// (`follow`), so a mouse wheel's steps glide like a trackpad's. Each frame
// writes only what changed (`paintWorld`), and React hears only when the
// nearest stop changes. `start` is the stop to open on (a link to a node,
// or the reader's place when the layout changes).
export function useCamera(onStop: (stop: number) => void, start = 0) {
  const track = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const edges = useRef(new Map<string, SVGElement>())
  const size = useElementSize(stage)
  const heights = useCardHeights(world, size.width)
  const layout = useMemo(() => layoutWorld(size, heights), [size, heights])
  // where it opens, fixed at mount
  const [opening] = useState(start)
  const [at, setAt] = useState(opening)
  const motion = useRef({ shown: opening, target: opening, last: 0, frame: 0, at: -1 })

  const surface = (): Surface => ({
    stage: stage.current,
    world: world.current,
    edges: edges.current,
  })
  const report = useEffectEvent((nearest: number) => {
    if (nearest === motion.current.at) return
    motion.current.at = nearest
    setAt(nearest)
    onStop(nearest)
  })
  const paint = useEffectEvent((stop: number) => report(paintWorld(surface(), layout, stop)))
  // glides `shown` toward `target`, a frame at a time, unless already on its way
  const glide = useEffectEvent(() => {
    const m = motion.current
    if (m.frame) return
    const tick = (now: number) => {
      m.shown = follow(m.shown, m.target, Math.min(64, now - m.last))
      m.last = now
      paint(m.shown)
      m.frame = m.shown === m.target ? 0 : requestAnimationFrame(tick)
    }
    m.last = performance.now()
    m.frame = requestAnimationFrame(tick)
  })

  // before the first paint: no frame shows the world unplaced
  useLayoutEffect(() => {
    const m = motion.current
    // opening on a node: the page goes there at once
    const top = opening > 0 ? stopTop(track, stage, opening) : null
    if (top !== null) window.scrollTo({ top, behavior: 'instant' })
    // the camera starts where the page is, without gliding there
    m.shown = m.target = scrolledTo(track, stage)
    paint(m.shown)
    const onScroll = () => {
      m.target = scrolledTo(track, stage)
      glide()
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(m.frame)
      m.frame = 0
    }
  }, [opening])

  // a new screen size is a new layout, and a screen of scrolling a new
  // length: the page goes back to the node the reader was on. Any other new
  // layout (a card grew) moves where the camera is going, and it glides on.
  const height = useRef(size.height)
  useLayoutEffect(() => {
    const m = motion.current
    const resized = height.current !== layout.stage.height
    if (resized && height.current > 0) {
      // the node it was going to: one met mid-glide would put it back
      const top = stopTop(track, stage, Math.round(m.target))
      if (top !== null) window.scrollTo({ top, behavior: 'instant' })
    }
    height.current = layout.stage.height
    m.target = scrolledTo(track, stage)
    if (resized) m.shown = m.target
    const now = { stage: stage.current, world: world.current, edges: edges.current }
    report(paintWorld(now, layout, m.shown))
    if (m.shown !== m.target) glide()
  }, [layout])

  // where ← and → step from (`useAim`)
  const { aim, aimAt } = useAim()
  const scrollTo = (stop: number) => {
    const top = stopTop(track, stage, stop)
    if (top === null) return
    aimAt(clampStop(stop))
    window.scrollTo({ top, behavior: 'smooth' })
  }
  // ← and → step from where the page is going: the stop asked for, or the
  // scroll's own (the camera may still be gliding behind it)
  const from = () => aim.current ?? Math.round(motion.current.target)
  useStopKeys(stage, from, scrollTo, () => onWalk(track))
  return { track, stage, world, edges, layout, at, scrollTo }
}
