import { afterEach, describe, expect, it, vi } from 'vitest'

import { focusHeading, focusLost, focusOn, focusOnArrival } from './focus'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('focusOn', () => {
  it('focuses an element and says whether it could', () => {
    document.body.innerHTML = '<button>go</button>'
    const button = document.querySelector('button')
    expect(focusOn(button)).toBe(true)
    expect(document.activeElement).toBe(button)
    expect(focusOn(null)).toBe(false)
  })
})

describe('focusHeading', () => {
  it("focuses the page's heading, which takes focus without a tab stop or a ring", () => {
    document.body.innerHTML = '<main id="main" tabindex="-1"><h1>Build a graph</h1></main>'
    expect(focusHeading()).toBe(true)
    const heading = document.querySelector('h1')
    expect(document.activeElement).toBe(heading)
    expect(heading?.getAttribute('tabindex')).toBe('-1')
    expect(heading?.classList.contains('outline-none')).toBe(true)
  })

  it('falls back to the main region when the page has no heading', () => {
    document.body.innerHTML = '<main id="main" tabindex="-1"><p>text</p></main>'
    expect(focusHeading()).toBe(true)
    expect(document.activeElement?.id).toBe('main')
  })
})

describe('focusLost', () => {
  it('is true on the body and inside something that is closing', () => {
    document.body.innerHTML =
      '<button id="kept">kept</button><div role="dialog" data-state="closed"><button id="closing">x</button></div>'
    expect(focusLost()).toBe(true)
    document.getElementById('closing')?.focus()
    expect(focusLost()).toBe(true)
    document.getElementById('kept')?.focus()
    expect(focusLost()).toBe(false)
  })
})

describe('focusOnArrival', () => {
  type Listener = Parameters<Parameters<typeof focusOnArrival>[0]['subscribe']>[0]
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
  const router = (pathname: string) => {
    const listeners: Listener[] = []
    return {
      state: { location: { pathname } },
      subscribe: (listener: Listener) => {
        listeners.push(listener)
        return vi.fn()
      },
      go: (to: string, state = 'idle') =>
        listeners.forEach((l) => l({ location: { pathname: to }, navigation: { state } })),
    }
  }

  it("focuses the new page's heading when focus was lost on the way", async () => {
    document.body.innerHTML = '<main id="main" tabindex="-1"><h1>Landing</h1></main>'
    const app = router('/')
    focusOnArrival(app)
    app.go('/graph/build')
    // the old page is still there for a frame: its heading is not the one
    await frame()
    expect(document.activeElement).toBe(document.body)
    document.body.innerHTML = '<main id="main" tabindex="-1"><h1>Build a graph</h1></main>'
    await frame()
    expect(document.activeElement?.textContent).toBe('Build a graph')
  })

  it('settles for the heading it has when the page keeps its heading', async () => {
    document.body.innerHTML = '<main id="main" tabindex="-1"><h1>Run</h1></main>'
    const app = router('/graph/run/bfs')
    focusOnArrival(app)
    app.go('/graph/run/dfs')
    for (let frames = 0; frames < 22; frames++) await frame()
    expect(document.activeElement?.tagName).toBe('H1')
  })

  it('leaves focus on a link that stayed, and ignores a page still loading or unchanged', async () => {
    document.body.innerHTML =
      '<a href="#" id="tab">Run</a><main id="main" tabindex="-1"><h1>Run</h1></main>'
    const app = router('/graph/build')
    focusOnArrival(app)
    document.getElementById('tab')?.focus()
    app.go('/graph/run')
    await frame()
    expect(document.activeElement?.id).toBe('tab')
    document.getElementById('tab')?.blur()
    app.go('/graph/learn', 'loading')
    app.go('/graph/run')
    await frame()
    expect(document.activeElement).toBe(document.body)
  })
})
