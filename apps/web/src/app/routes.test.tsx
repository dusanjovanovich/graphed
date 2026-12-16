import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderApp } from '@/test/render-app'

// the top bar's view tabs (jsdom also has the phone bar, which CSS hides)
const rail = () => screen.getAllByRole('navigation', { name: 'Views' })[0]!

describe('routes', () => {
  it('opens Build under the structure and marks it in the rail', async () => {
    const { router } = renderApp('/graph')
    await waitFor(() => expect(router.state.location.pathname).toBe('/graph/build'))
    expect(within(rail()).getByRole('link', { name: 'Build' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(rail()).getByRole('link', { name: 'Run' })).not.toHaveAttribute('aria-current')
  })

  it('sends a missing or unknown algorithm to the first one', async () => {
    const { router } = renderApp('/graph/run/nope')
    await waitFor(() => expect(router.state.location.pathname).toBe('/graph/run/bfs'))
    expect(await screen.findByRole('button', { name: 'Algorithm: BFS' })).toBeInTheDocument()
    expect(within(rail()).getByRole('link', { name: 'Run' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('switches the algorithm through the URL', async () => {
    const { router, user } = renderApp('/graph/run/bfs')
    await user.click(await screen.findByRole('button', { name: 'Algorithm: BFS' }))
    await user.click(await screen.findByRole('menuitemradio', { name: /^Depth-first search/ }))
    expect(router.state.location.pathname).toBe('/graph/run/dfs')
    await router.navigate(-1)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Algorithm: BFS' })).toBeInTheDocument(),
    )
  })

  it('marks the structure in the rail only under its address', async () => {
    const { router } = renderApp('/graph/build')
    const graph = await screen.findByRole('link', { name: 'Graph' })
    expect(graph).toHaveAttribute('aria-current', 'true')
    await act(() => router.navigate('/nope'))
    await screen.findByRole('heading', { name: 'Page not found' })
    expect(screen.getByRole('link', { name: 'Graph' })).not.toHaveAttribute('aria-current')
  })

  it('keeps the views alive across a page that is not found', async () => {
    const { router } = renderApp('/graph/build')
    const canvas = await screen.findByRole('group', { name: 'Graph canvas' })
    await act(() => router.navigate('/graph/nope'))
    await screen.findByRole('heading', { name: 'Page not found' })
    await act(() => router.navigate('/graph/build'))
    // the same canvas, not a new one: Build was hidden, not unmounted
    expect(await screen.findByRole('group', { name: 'Graph canvas' })).toBe(canvas)
  })

  it('shows Learn for the algorithm in the URL', async () => {
    renderApp('/graph/learn/dfs')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Depth-first search' }),
    ).toBeInTheDocument()
  })

  it('shows a not-found page inside the shell for an unknown path', async () => {
    const { router, user } = renderApp('/nowhere')
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(rail()).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Go to Build' }))
    expect(router.state.location.pathname).toBe('/graph/build')
  })

  it('takes the view from the matched route, not the spelling of the path', async () => {
    const { user } = renderApp('/graph/Build')
    expect(within(rail()).getByRole('link', { name: 'Build' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('button', { name: 'Add node' })).toBeEnabled()
    await user.keyboard('n')
    expect(screen.getByText(/^8 nodes/)).toBeInTheDocument()
  })

  it('edits nothing under a path that is not a view', async () => {
    const { store, user } = renderApp('/graph/build/x')
    await user.keyboard('n')
    await user.keyboard('f')
    expect(store.getState().document.graph.present.nodes).toHaveLength(7)
  })
})
