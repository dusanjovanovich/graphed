import { act, render, screen } from '@testing-library/react'
import { Fragment, useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { forgetKept, useKeptScroll, useKeptState } from './use-kept-state'

function Counter({ id, initial = 0 }: { id: string; initial?: number }) {
  const [count, setCount] = useKeptState(id, initial)
  return (
    <button type="button" onClick={() => setCount((n) => n + 1)} data-testid={id}>
      {count}
    </button>
  )
}

describe('useKeptState', () => {
  it('behaves like useState', () => {
    render(<Counter id="plain" initial={3} />)
    expect(screen.getByTestId('plain').textContent).toBe('3')
    act(() => screen.getByTestId('plain').click())
    expect(screen.getByTestId('plain').textContent).toBe('4')
  })

  it('reads the value back after a remount', () => {
    const { rerender } = render(
      <Fragment key="en">
        <Counter id="remount" />
      </Fragment>,
    )
    act(() => screen.getByTestId('remount').click())
    act(() => screen.getByTestId('remount').click())
    rerender(
      <Fragment key="de">
        <Counter id="remount" />
      </Fragment>,
    )
    expect(screen.getByTestId('remount').textContent).toBe('2')
  })

  it('keeps each key apart, and follows a key that changes', () => {
    const { rerender } = render(<Counter id="a" initial={1} />)
    act(() => screen.getByTestId('a').click())
    rerender(<Counter id="b" initial={10} />)
    expect(screen.getByTestId('b').textContent).toBe('10')
    rerender(<Counter id="a" initial={1} />)
    expect(screen.getByTestId('a').textContent).toBe('2')
  })
})

function Scroller({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useKeptScroll(id, ref)
  return <div ref={ref} data-testid={id} />
}

// jsdom has no layout: the content's height is whatever the test says
let contentHeight = 1000
const heights = { scrollHeight: () => contentHeight, clientHeight: () => 200 }

describe('useKeptScroll', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => setTimeout(() => cb(0), 0))
    vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id))
    for (const [name, read] of Object.entries(heights))
      Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get: read })
  })
  afterEach(() => {
    for (const name of Object.keys(heights)) Reflect.deleteProperty(HTMLElement.prototype, name)
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('puts the scroll position back after a remount, as a share of the content', () => {
    contentHeight = 1000
    const { rerender } = render(
      <Fragment key="en">
        <Scroller id="pane" />
      </Fragment>,
    )
    const first = screen.getByTestId('pane')
    first.scrollTop = 400
    act(() => {
      first.dispatchEvent(new Event('scroll'))
      vi.runAllTimers()
    })
    // half way through 800 scrollable pixels; the content is now taller
    contentHeight = 1400
    rerender(
      <Fragment key="de">
        <Scroller id="pane" />
      </Fragment>,
    )
    expect(screen.getByTestId('pane').scrollTop).toBe(600)
  })

  it('starts at the top for a key it has not seen', () => {
    render(<Scroller id="new-pane" />)
    expect(screen.getByTestId('new-pane').scrollTop).toBe(0)
  })
})

describe('forgetKept', () => {
  it('starts everything over', () => {
    const { rerender } = render(
      <Fragment key="en">
        <Counter id="forget" />
      </Fragment>,
    )
    act(() => screen.getByTestId('forget').click())
    forgetKept()
    rerender(
      <Fragment key="de">
        <Counter id="forget" />
      </Fragment>,
    )
    expect(screen.getByTestId('forget').textContent).toBe('0')
  })
})
