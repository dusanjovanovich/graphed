import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { selectionSet, selectSelection } from '@/store/editor'
import { renderApp } from '@/test/render-app'

describe('shell', () => {
  it('lists every structure in the rail, and none as coming', async () => {
    renderApp('/tree/build')
    const rail = await screen.findByRole('navigation', { name: 'Structures' })
    expect(rail).toBeInTheDocument()
    // the structure all views work on; the view tab is the page
    expect(screen.getByRole('link', { name: 'Tree' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('link', { name: 'Graph' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: 'Heap' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: 'B-tree' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: 'Trie' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: 'Segments' })).not.toHaveAttribute('aria-current')
    // every structure is here: nothing is listed as coming
    expect(screen.queryByText('Soon')).not.toBeInTheDocument()
  })

  it('gives every view one top heading naming it; the wordmark is not one', async () => {
    const { router } = renderApp('/graph/build')
    const one = async (name: RegExp) => {
      await screen.findByRole('heading', { level: 1, name })
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    }
    await one(/^Build a graph$/)
    await act(() => router.navigate('/graph/run/bfs'))
    await one(/^Breadth-first search, step by step$/)
    await act(() => router.navigate('/graph/learn/bfs'))
    await one(/^Breadth-first search$/)
  })

  it('keeps the view when another structure is picked, on its last algorithm', async () => {
    const { router, user } = renderApp('/graph/run/dfs')
    const rail = await screen.findByRole('navigation', { name: 'Structures' })
    expect(within(rail).getByRole('link', { name: 'Tree' })).toHaveAttribute('href', '/tree/run')
    await user.click(within(rail).getByRole('link', { name: 'Tree' }))
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/tree\/run\/./), {
      timeout: 4000,
    })
    const tree = router.state.location.pathname
    // the provider has recorded it once the Tree link itself shows it
    await waitFor(
      () => expect(within(rail).getByRole('link', { name: 'Tree' })).toHaveAttribute('href', tree),
      { timeout: 10_000 },
    )
    // the graph link goes back to the algorithm it last showed
    expect(within(rail).getByRole('link', { name: 'Graph' })).toHaveAttribute(
      'href',
      '/graph/run/dfs',
    )
    await act(() => router.navigate('/graph/run/dfs'))
    await waitFor(
      () => expect(within(rail).getByRole('link', { name: 'Tree' })).toHaveAttribute('href', tree),
      { timeout: 10_000 },
    )
    await act(() => router.navigate('/graph/learn/bfs'))
    expect(within(rail).getByRole('link', { name: 'Heap' })).toHaveAttribute('href', '/heap/learn')
    await act(() => router.navigate('/graph/build'))
    expect(within(rail).getByRole('link', { name: 'Heap' })).toHaveAttribute('href', '/heap/build')
  })

  it('remembers the last algorithm of each structure', async () => {
    const { router } = renderApp('/graph/run/dfs')
    const rail = await screen.findByRole('navigation', { name: 'Structures' })
    await act(() => router.navigate('/tree/run/inorder'))
    await act(() => router.navigate('/heap/run'))
    expect(within(rail).getByRole('link', { name: 'Graph' })).toHaveAttribute(
      'href',
      '/graph/run/dfs',
    )
    expect(within(rail).getByRole('link', { name: 'Tree' })).toHaveAttribute(
      'href',
      '/tree/run/inorder',
    )
  })

  it('opens the command palette with ⌘K and runs what is chosen', async () => {
    const { router, user } = renderApp('/graph/build')
    await screen.findByRole('navigation', { name: 'Structures' })
    await user.keyboard('{Control>}k{/Control}')
    const search = await screen.findByRole('combobox')
    await user.type(search, 'Dijkstra')
    await user.keyboard('{Enter}')
    await waitFor(() => expect(router.state.location.pathname).toBe('/graph/run/dijkstra'))
    await waitFor(() => expect(screen.queryByRole('combobox')).toBeNull())
  })

  it('keeps the palette current while it is open', async () => {
    const { store, user } = renderApp('/graph/build')
    await screen.findByRole('navigation', { name: 'Structures' })
    await user.keyboard('{Control>}k{/Control}')
    await screen.findByRole('combobox')
    // nothing selected: nothing to delete
    expect(screen.queryByRole('option', { name: /^Delete/ })).toBeNull()
    act(() => {
      store.dispatch(selectionSet(['n1']))
    })
    expect(await screen.findByRole('option', { name: /^Delete/ })).toBeInTheDocument()
  })

  it("leaves Build's selection alone when Escape is pressed in Learn", async () => {
    const { store, user, router } = renderApp('/graph/build')
    await screen.findByRole('navigation', { name: 'Structures' })
    act(() => {
      store.dispatch(selectionSet(['n1']))
    })
    await act(() => router.navigate('/graph/learn/bfs'))
    await screen.findByRole('heading', { level: 1, name: /Breadth-first search/ })
    await user.keyboard('{Escape}')
    expect(selectSelection(store.getState())).toEqual(['n1'])
  })

  it('opens the keyboard shortcuts with ?, listing commands from the registry', async () => {
    const { user } = renderApp('/graph/build')
    await screen.findByRole('navigation', { name: 'Structures' })
    await user.keyboard('?')
    const sheet = await screen.findByRole('dialog', { name: 'Keyboard shortcuts' })
    expect(sheet).toHaveTextContent('Add node')
    expect(sheet).toHaveTextContent('Play or pause')
  })

  it("lists a structure's gestures in the sheet, not another's", async () => {
    const { user } = renderApp('/heap/build')
    await screen.findByRole('group', { name: 'Heap canvas' })
    await user.keyboard('?')
    const sheet = await screen.findByRole('dialog', { name: 'Keyboard shortcuts' })
    expect(sheet).toHaveTextContent('Edit its key')
    expect(sheet).toHaveTextContent('Double-click a node')
    expect(sheet).not.toHaveTextContent('Join their sets')
  })

  it("lists a structure's commands on a Run page opened cold", async () => {
    const { user } = renderApp('/trie/run/trie-insert')
    await screen.findByRole('navigation', { name: 'Structures' })
    await user.keyboard('?')
    const sheet = await screen.findByRole('dialog', { name: 'Keyboard shortcuts' })
    expect(sheet).toHaveTextContent('Add word')
  })

  it('hides and shows the side pane with \\', async () => {
    const { user } = renderApp('/graph/build')
    expect(await screen.findByRole('separator', { name: 'Pane width' })).toBeInTheDocument()
    await user.keyboard('\\')
    expect(screen.queryByRole('separator', { name: 'Pane width' })).toBeNull()
    await user.keyboard('\\')
    expect(screen.getByRole('separator', { name: 'Pane width' })).toBeInTheDocument()
  })
})
