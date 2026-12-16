import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'

import { renderApp } from '@/test/render-app'

// a wide screen that allows motion: the page is the graph world
beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: !query.includes('prefers-reduced-motion: reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  vi.stubGlobal('innerWidth', 1440)
  vi.stubGlobal('innerHeight', 900)
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  // the stage measures a laptop screen below the header (jsdom measures 0)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1440)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(852)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const disc = (id: string) => document.querySelector(`[data-node="${id}"]`)

describe('the landing world', () => {
  it('draws every node in the canvas look for where the reader is', () => {
    renderApp('/')
    expect(disc('you')).toHaveAttribute('data-state', 'current')
    expect(disc('build')).toHaveAttribute('data-state', 'frontier')
    expect(disc('open')).toHaveAttribute('data-state', 'unseen')
    // the next stop is marked so beside its dot
    expect(disc('build')).toHaveTextContent('Buildnext')
    // every edge is there, not drawn yet beyond the first stop
    expect(document.querySelectorAll('[data-edge]')).toHaveLength(11)
  })

  it('draws each piece of an idle edge once, with no repeated keys', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    renderApp('/')
    const keyed = errors.mock.calls.filter((call) => String(call[0]).includes('same key'))
    expect(keyed).toEqual([])
    // every edge's idle pieces sit beside its walked line, one per segment
    for (const walked of document.querySelectorAll('[data-edge]'))
      expect(walked.parentElement?.querySelectorAll('line').length).toBeGreaterThan(0)
  })

  it('opens on the whole walk drawn small, the headline beside it', () => {
    renderApp('/')
    const you = document.getElementById('you')!
    expect(within(you).getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(you).toHaveTextContent('Scroll to walk')
    const overview = document.querySelector('[data-dive="overview"]')!
    expect(overview).toHaveAttribute('aria-hidden', 'true')
    expect(overview).toHaveTextContent('you are here')
  })

  it('says in the corner what the walk’s queue just did', () => {
    renderApp('/')
    const panel = screen.getByRole('navigation', { name: 'This page, as a graph' })
    expect(panel).toHaveTextContent('Dequeue you, enqueue Build.')
    // the queue as it stands, front first
    expect(panel).toHaveTextContent('waiting:Build')
    // marked, not disabled: a focused button that turned disabled would lose the focus
    expect(within(panel).getByRole('button', { name: 'Back to the whole page' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('maps the page in the corner, and goes to a node from it', () => {
    renderApp('/')
    const map = screen.getByRole('navigation', { name: 'This page, as a graph' })
    const links = within(map).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '#you',
      '#build',
      '#graphs',
      '#trees',
      '#keys',
      '#sets',
      '#run',
      '#learn',
      '#cpp',
      '#free',
      '#next',
      '#open',
    ])
    expect(links[0]).toHaveAttribute('aria-current', 'step')
    fireEvent.click(within(map).getByRole('link', { name: 'Learn' }))
    expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'smooth' }))
  })

  it('moves node to node with → and ←, and to a card whose link gets focus', async () => {
    const { user } = renderApp('/')
    await user.keyboard('{ArrowRight}')
    expect(window.scrollTo).toHaveBeenCalledTimes(1)
    await user.keyboard('{ArrowLeft}')
    expect(window.scrollTo).toHaveBeenCalledTimes(2)
    const last = within(document.getElementById('open')!).getByRole('link', {
      name: /Open the app/,
    })
    act(() => last.focus())
    // a frame later, after the browser's own scroll to the link
    await vi.waitFor(() => expect(window.scrollTo).toHaveBeenCalledTimes(3))
  })

  it('goes back to the opening with Escape', async () => {
    const { user } = renderApp('/')
    await user.keyboard('{ArrowRight}{Escape}')
    expect(vi.mocked(window.scrollTo).mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({ top: 0, behavior: 'smooth' }),
    )
  })

  it('adds up quick presses of →, each one a node further', async () => {
    const { user } = renderApp('/')
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
    // one screen (852 px) per node, from where the last press was heading
    expect(vi.mocked(window.scrollTo).mock.calls.map(([options]) => options)).toEqual([
      expect.objectContaining({ top: 852 }),
      expect.objectContaining({ top: 1704 }),
      expect.objectContaining({ top: 2556 }),
    ])
  })

  const tops = () => vi.mocked(window.scrollTo).mock.calls.map(([options]) => options)
  const press = (key: string) => fireEvent.keyDown(window, { key })

  it('steps from where the page is after the keyboard scrolls it', () => {
    renderApp('/')
    press('ArrowRight')
    press('ArrowRight')
    press('PageDown')
    press('ArrowRight')
    // one node past where the camera is (jsdom keeps it on the first)
    expect(tops().at(-1)).toEqual(expect.objectContaining({ top: 852 }))
  })

  it('steps from where the page is once a jump has ended', () => {
    renderApp('/')
    press('ArrowRight')
    act(() => {
      window.dispatchEvent(new Event('scrollend'))
    })
    press('ArrowRight')
    expect(tops().at(-1)).toEqual(expect.objectContaining({ top: 852 }))
  })

  it('takes a jump as ended a moment after the last scroll, without scrollend', () => {
    // a browser without it
    const scrollend = Object.getOwnPropertyDescriptor(window, 'onscrollend')
    Reflect.deleteProperty(window, 'onscrollend')
    onTestFinished(() => {
      if (scrollend) Object.defineProperty(window, 'onscrollend', scrollend)
      vi.useRealTimers()
    })
    vi.useFakeTimers()
    renderApp('/')
    press('ArrowRight')
    act(() => {
      window.dispatchEvent(new Event('scroll'))
      vi.advanceTimersByTime(700)
    })
    press('ArrowRight')
    expect(tops().at(-1)).toEqual(expect.objectContaining({ top: 852 }))
  })

  it('fetches the screenshots the world shows at once, before the camera gets there', () => {
    const sources: string[] = []
    class FakeImage {
      sizes = ''
      srcset = ''
      decode = () => Promise.resolve()
      set src(value: string) {
        sources.push(value)
      }
    }
    vi.stubGlobal('Image', FakeImage)
    vi.useFakeTimers()
    onTestFinished(() => {
      vi.useRealTimers()
    })
    renderApp('/')
    act(() => {
      vi.advanceTimersByTime(800)
    })
    // Build, Run, Learn and C++, and the first structure of each of the four families
    expect(sources).toHaveLength(8)
    expect(sources.some((src) => src.includes('structure-btree'))).toBe(true)
    expect(sources.some((src) => src.includes('structure-trie'))).toBe(false)
  })

  it('opens on the node a link names', () => {
    window.history.replaceState(null, '', '/#learn')
    renderApp('/#learn')
    // the page jumps to Learn's place at once (jsdom can't scroll, so the
    // camera itself isn't checked here; e2e does)
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 7 * 852, behavior: 'instant' })
    window.history.replaceState(null, '', '/')
  })

  it("reads straight down when a card can't fit the screen", () => {
    const rect = Element.prototype.getBoundingClientRect
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      // every card is taller than the 852-px stage
      return this.tagName === 'SECTION' ? new DOMRect(0, 0, 820, 900) : rect.call(this)
    })
    renderApp('/')
    expect(screen.queryByRole('navigation', { name: 'This page, as a graph' })).toBeNull()
    expect(document.getElementById('you')?.closest('ol')).not.toBeNull()
  })

  it("keeps gliding when a card's height changes mid-glide", () => {
    const frames: FrameRequestCallback[] = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback)
      return frames.length
    })
    // the cards' observer, to say a card changed size
    const cards: ResizeObserverCallback[] = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        callback: ResizeObserverCallback
        constructor(callback: ResizeObserverCallback) {
          this.callback = callback
        }
        observe(target: Element) {
          if (target.tagName === 'SECTION' && !cards.includes(this.callback))
            cards.push(this.callback)
        }
        unobserve() {}
        disconnect() {}
      },
    )
    // the page scrolled a screen down (the track a screen above the stage),
    // with cards of a height that fits
    const page = { scrolled: false, card: 300 }
    const rect = Element.prototype.getBoundingClientRect
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      if (this.tagName === 'SECTION') return new DOMRect(0, 0, 820, page.card)
      if (page.scrolled && this.querySelector(':scope > .sticky')) return new DOMRect(0, -852, 0, 0)
      return rect.call(this)
    })
    renderApp('/')
    page.scrolled = true
    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })
    act(() => frames.shift()?.(performance.now() + 16))
    // on its way to the next node, a card grows
    page.card = 320
    act(() => {
      for (const callback of cards) {
        const sections = [...document.querySelectorAll('section')]
        callback(
          sections.map((target) => ({ target }) as unknown as ResizeObserverEntry),
          {} as ResizeObserver,
        )
      }
    })
    // the camera is still on its way, not snapped there
    expect(frames.length).toBeGreaterThan(0)
    act(() => frames.shift()?.(performance.now() + 32))
    expect(frames.length).toBeGreaterThan(0)
  })

  it('follows the scroll, frame by frame, until it arrives', () => {
    const frames: FrameRequestCallback[] = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback)
      return frames.length
    })
    renderApp('/')
    // the structure tabs' panels each ask for a frame as they mount; only
    // the camera's frames are followed here
    frames.splice(0)
    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })
    // the camera is already where the scroll is (jsdom measures nothing), so
    // one frame settles it
    act(() => frames.shift()?.(performance.now() + 16))
    expect(frames).toHaveLength(0)
  })
})
