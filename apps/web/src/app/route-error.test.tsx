import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'

import { createSafeStorage } from '@graphed/hooks'
import { makeStore } from '@/store'
import { selectGraph } from '@/store/document'

import { RouteError } from './route-error'

// A route that crashes until `broken` is cleared, under the real RouteError.
function renderCrash(error: unknown = new Error('boom')) {
  const state = { broken: true }
  function Flaky() {
    // oxlint-disable-next-line only-throw-error -- a non-Error throw is a case under test
    if (state.broken) throw error
    return <p>recovered</p>
  }
  const store = makeStore({ storage: createSafeStorage(() => undefined) })
  const router = createMemoryRouter(
    [
      {
        ErrorBoundary: RouteError,
        children: [
          { path: 'run', Component: Flaky },
          { path: 'build', element: <p>build</p> },
        ],
      },
    ],
    { initialEntries: ['/run'] },
  )
  render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  )
  return { state, store, router, user: userEvent.setup() }
}

describe('a crashed route', () => {
  it('shows the error and renders the route again on "Try again"', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { state, user } = renderCrash()
    expect(screen.getByText(/Error: boom/)).toBeInTheDocument()
    state.broken = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('recovered')).toBeInTheDocument()
  })

  it('says so when a part could not be loaded, and offers no fresh start for it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderCrash(new TypeError('Failed to fetch dynamically imported module: /assets/run.js'))
    expect(screen.getByText("Couldn't load this part")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    // the graph isn't the cause, so there is nothing to start over
    expect(screen.queryByRole('button', { name: 'Start over' })).toBeNull()
  })

  it('loads the starter graph and goes to Build on "Start over"', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { store, router, user } = renderCrash()
    await user.click(screen.getByRole('button', { name: 'Start over' }))
    expect(router.state.location.pathname).toBe('/graph/build')
    // the large tree the app starts with, not the test's small one
    expect(selectGraph(store.getState()).nodes).toHaveLength(21)
  })

  it('copies the details, and survives a refused clipboard', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { user } = renderCrash()
    // after userEvent.setup(), which installs its own clipboard
    const writeText = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockRejectedValue(new Error('denied'))
    await user.click(screen.getByRole('button', { name: 'Copy details' }))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Error: boom'))
    expect(screen.getByText(/Error: boom/)).toBeInTheDocument()
  })

  it('describes a thrown value that is not an Error', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderCrash('plain text')
    expect(screen.getByText('plain text')).toBeInTheDocument()
  })
})
