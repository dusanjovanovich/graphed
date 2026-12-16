import { useEffect, useEffectEvent, useLayoutEffect, useState, type RefObject } from 'react'

import { isNode, STOPS, type NodeId } from './graph'

type Ref<T> = RefObject<T | null>

const heightOf = (element: Element) => Math.ceil(element.getBoundingClientRect().height)

// Each card's height as rendered (its text wraps by language and screen),
// so rows are as tall as what they hold. Measured before the first paint at
// each width, and again when a card changes (fonts, language).
export function useCardHeights(world: Ref<HTMLElement>, width: number) {
  const [heights, setHeights] = useState<Partial<Record<NodeId, number>>>({})
  const measure = useEffectEvent((sections: Iterable<Element>) =>
    setHeights((before) => {
      const next = { ...before }
      for (const section of sections) if (isNode(section.id)) next[section.id] = heightOf(section)
      return STOPS.every((id) => next[id] === before[id]) ? before : next
    }),
  )
  useLayoutEffect(() => {
    // at the stage's width once it's known; again whenever it changes
    // oxlint-disable-next-line react/set-state-in-effect -- measuring the DOM before the first paint is what a layout effect is for
    if (width > 0) measure(world.current?.querySelectorAll('section') ?? [])
  }, [world, width])
  useEffect(() => {
    const w = world.current
    if (!w || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver((entries) => measure(entries.map((entry) => entry.target)))
    for (const section of w.querySelectorAll('section')) observer.observe(section)
    return () => observer.disconnect()
  }, [world])
  return heights
}
