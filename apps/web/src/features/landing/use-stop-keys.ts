import { useEffect, useEffectEvent, type RefObject } from 'react'

import { targetUsesKey, useHotkeys } from '@graphed/hooks'

import { STOPS } from './graph'

// ← and → go node to node and Escape back to the opening, while the walk is
// on screen, and not while the focused control uses the key itself (a tab
// list its arrows; an open menu or list keeps every key). A link focused by
// Tab sits in a card the camera may not show, so the page goes there.
export function useStopKeys(
  stage: RefObject<HTMLElement | null>,
  from: () => number,
  scrollTo: (stop: number) => void,
  // whether the walk is what the reader sees (not the footer below it)
  onWalk: () => boolean,
) {
  const goTo = useEffectEvent(scrollTo)
  useEffect(() => {
    const s = stage.current
    const onFocus = (event: FocusEvent) => {
      const id = event.target instanceof Element ? event.target.closest('section')?.id : undefined
      const stop = STOPS.findIndex((node) => node === id)
      // after the browser's own scroll to the focused link (Safari's comes
      // after this event, and would cut the glide short)
      if (stop >= 0) requestAnimationFrame(() => goTo(stop))
    }
    s?.addEventListener('focusin', onFocus)
    return () => s?.removeEventListener('focusin', onFocus)
  }, [stage])
  useHotkeys(
    [
      { key: 'ArrowRight', to: () => from() + 1 },
      { key: 'ArrowLeft', to: () => from() - 1 },
      { key: 'Escape', to: () => 0 },
    ],
    (item) => [{ key: item.key }],
    (item) => scrollTo(item.to()),
    {
      skip: (event) => !onWalk() || targetUsesKey(event),
    },
  )
}
