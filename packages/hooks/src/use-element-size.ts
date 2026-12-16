import { useLayoutEffect, useState, type RefObject } from 'react'

import { useResizeObserver } from './use-resize-observer'

export interface ElementSize {
  width: number
  height: number
}

const NONE: ElementSize = { width: 0, height: 0 }

// An element's size, measured before the first paint (so what is laid out
// from it is right from the start) and again whenever it changes. 0 × 0
// until the element is there. The same object while the size holds.
export function useElementSize(ref: RefObject<Element | null>): ElementSize {
  const [size, setSize] = useState(NONE)
  useLayoutEffect(() => {
    const element = ref.current
    // oxlint-disable-next-line react/set-state-in-effect -- measuring the DOM before the first paint is what a layout effect is for
    if (element) setSize({ width: element.clientWidth, height: element.clientHeight })
  }, [ref])
  useResizeObserver(ref, ({ contentRect: { width, height } }) =>
    setSize((before) =>
      before.width === width && before.height === height ? before : { width, height },
    ),
  )
  return size
}
