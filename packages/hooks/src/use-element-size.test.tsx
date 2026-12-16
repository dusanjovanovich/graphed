import { act, render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useElementSize, type ElementSize } from './use-element-size'

afterEach(() => vi.unstubAllGlobals())

function Box({ seen }: { seen: ElementSize[] }) {
  const ref = useRef<HTMLDivElement>(null)
  seen.push(useElementSize(ref))
  return <div ref={ref} />
}

describe('useElementSize', () => {
  it('measures before the first paint, then follows resizes', () => {
    let fire: (entries: ResizeObserverEntry[]) => void = () => {}
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: (entries: ResizeObserverEntry[]) => void) {
          fire = cb
        }
        observe() {}
        disconnect() {}
      },
    )
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200)
    const seen: ElementSize[] = []
    render(<Box seen={seen} />)
    expect(seen.at(-1)).toEqual({ width: 300, height: 200 })
    const resized = (width: number, height: number) =>
      act(() => fire([{ contentRect: { width, height } } as ResizeObserverEntry]))
    resized(400, 200)
    expect(seen.at(-1)).toEqual({ width: 400, height: 200 })
    // the same size again keeps the same object
    const before = seen.at(-1)
    resized(400, 200)
    expect(seen.at(-1)).toBe(before)
  })
})
