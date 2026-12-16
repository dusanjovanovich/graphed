import { useEffect, useRef } from 'react'

import { isTypingTarget } from '@graphed/hooks'

// keys that scroll the page themselves; ← and → are the jumps, so not them
const SCROLL_KEYS = new Set(['PageDown', 'PageUp', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' '])
// how long after the last scroll a jump counts as over, where the browser
// doesn't say (no `scrollend`)
const SETTLE_MS = 700

// Where ← and → step from: the node a jump is heading to, so quick presses
// add up. Forgotten once the jump's scroll ends, or as soon as the reader
// scrolls some other way (wheel, touch, the scrollbar, the keyboard): from
// then on, where the page is is the truth.
export function useAim() {
  const aim = useRef<number | null>(null)
  useEffect(() => {
    const forget = () => (aim.current = null)
    const onKey = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.has(event.key) && !isTypingTarget(event.target)) forget()
    }
    const settling: { timer?: ReturnType<typeof setTimeout> } = {}
    const settle = () => {
      clearTimeout(settling.timer)
      settling.timer = setTimeout(forget, SETTLE_MS)
    }
    const ends = 'onscrollend' in window ? 'scrollend' : 'scroll'
    const onEnd = ends === 'scrollend' ? forget : settle
    const byHand = ['wheel', 'touchstart', 'pointerdown']
    for (const type of byHand) window.addEventListener(type, forget, { passive: true })
    window.addEventListener('keydown', onKey)
    window.addEventListener(ends, onEnd, { passive: true })
    return () => {
      for (const type of byHand) window.removeEventListener(type, forget)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(ends, onEnd)
      clearTimeout(settling.timer)
    }
  }, [])
  const aimAt = (stop: number) => {
    aim.current = stop
  }
  return { aim, aimAt }
}
