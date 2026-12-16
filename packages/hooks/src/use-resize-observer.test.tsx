import { render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useResizeObserver } from './use-resize-observer'

afterEach(() => vi.unstubAllGlobals())

function Box({ onResize }: { onResize: (entry: ResizeObserverEntry) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useResizeObserver(ref, onResize)
  return <div ref={ref} />
}

describe('useResizeObserver', () => {
  it('reports size changes and disconnects on unmount', () => {
    let fire: (entries: ResizeObserverEntry[]) => void = () => {}
    const disconnect = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: (entries: ResizeObserverEntry[]) => void) {
          fire = cb
        }
        observe() {}
        disconnect = disconnect
      },
    )
    const onResize = vi.fn()
    const { unmount } = render(<Box onResize={onResize} />)
    const entry = { contentRect: { width: 10 } } as ResizeObserverEntry
    fire([entry])
    expect(onResize).toHaveBeenCalledWith(entry)
    unmount()
    expect(disconnect).toHaveBeenCalled()
  })

  it('does nothing without ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    expect(() => render(<Box onResize={() => {}} />)).not.toThrow()
  })
})
