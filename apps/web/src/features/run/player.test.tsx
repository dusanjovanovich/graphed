import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { elementsRemoved, graphLoaded } from '@/store/document'
import { renderApp } from '@/test/render-app'
import { caption, openRun, pane, timeline } from '@/test/screen'

const control = (name: string) => within(timeline()).getByRole('button', { name })
const nodeLook = (id: string) =>
  document.querySelector(`[data-node-id="${id}"]`)?.getAttribute('data-look')

describe('the player', () => {
  it('starts on the first step: its message, roles and pseudocode line', async () => {
    const { user } = await openRun()
    expect(caption()).toHaveTextContent('Start at A: enqueue it and mark it visited')
    expect(nodeLook('n1')).toBe('frontier')
    expect(within(timeline()).getByText('1 / 7')).toBeInTheDocument()
    await user.click(within(pane()).getByRole('tab', { name: 'Code' }))
    const active = within(pane()).getByText('enqueue s and mark it visited').closest('li')
    expect(active).toHaveAttribute('aria-current', 'step')
  })

  it('steps with the buttons and the keyboard', async () => {
    const { user } = await openRun()
    await user.click(control('Next step'))
    expect(caption()).toHaveTextContent('Dequeue A')
    expect(nodeLook('n1')).toBe('current')
    await user.keyboard('{ArrowRight}')
    expect(caption()).toHaveTextContent('Mark B visited and enqueue it')
    await user.keyboard('{End}')
    expect(caption()).toHaveTextContent('Visited every node (3)')
    expect(control('Next step')).toHaveAttribute('aria-disabled', 'true')
    await user.keyboard('{Home}')
    expect(within(timeline()).getByText('1 / 7')).toBeInTheDocument()
    await user.keyboard('{ArrowLeft}')
    expect(within(timeline()).getByText('1 / 7')).toBeInTheDocument()
  })

  it('shows minor steps when detailed', async () => {
    const { user } = await openRun()
    await user.keyboard('.')
    expect(within(timeline()).getByText(/^1 \/ \d+$/).textContent).not.toBe('1 / 7')
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(caption()).toHaveTextContent('Look at B along A–B')
  })

  it('shows the aux structures and what changed', async () => {
    const { user } = await openRun()
    await user.click(control('Next step'))
    const queue = within(pane()).getByRole('region', { name: 'Queue' })
    expect(within(queue).getByText('Empty')).toBeInTheDocument()
    expect(within(queue).getByText('Left: A')).toBeInTheDocument()
    const changes = within(pane()).getByRole('region', { name: 'What changed' })
    expect(within(changes).getByText('A: Frontier → Current')).toBeInTheDocument()
    expect(within(changes).getByText('Out of Queue: A')).toBeInTheDocument()
  })

  it('picks the start node', async () => {
    const { user } = await openRun()
    await user.click(screen.getByRole('button', { name: 'Start node: A' }))
    await user.click(await screen.findByRole('menuitemradio', { name: 'C' }))
    expect(caption()).toHaveTextContent('Start at C')
  })

  it('says why an algorithm cannot run', async () => {
    const { store } = await openRun('/graph/run/bfs', 'A')
    act(() => void store.dispatch(elementsRemoved(['n1'])))
    expect(await screen.findByText("Can't run Breadth-first search")).toBeInTheDocument()
    expect(screen.getByText('Add a node first')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit the graph' })).toHaveAttribute(
      'href',
      '/graph/build',
    )
    expect(control('Play')).toBeDisabled()
  })

  it('plays and pauses with Space', async () => {
    const { user, store } = await openRun()
    await user.keyboard(' ')
    expect(control('Pause')).toBeInTheDocument()
    await user.keyboard(' ')
    expect(control('Play')).toBeInTheDocument()
    expect(store.getState().player.playing).toBe(false)
  })

  it('leaves Space to a focused button', async () => {
    const { user } = await openRun()
    control('Next step').focus()
    await user.keyboard(' ')
    // the button stepped; playback didn't start
    expect(within(timeline()).getByText('2 / 7')).toBeInTheDocument()
    expect(control('Play')).toBeInTheDocument()
  })

  it('plays with Space while a link or the selected tab has focus', async () => {
    const { user } = await openRun()
    // Space doesn't follow a link or press a selected tab, so the player
    // takes it (clicking the view's own link leaves focus on it)
    screen.getAllByRole('link', { name: 'Run' })[0]?.focus()
    await user.keyboard(' ')
    expect(control('Pause')).toBeInTheDocument()
    within(pane()).getByRole('tab', { selected: true }).focus()
    await user.keyboard(' ')
    expect(control('Play')).toBeInTheDocument()
  })

  it('leaves Enter to a focused link', async () => {
    const { user, router } = await openRun()
    screen.getAllByRole('link', { name: 'Learn' })[0]?.focus()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(router.state.location.pathname).toBe('/graph/learn/bfs'))
  })

  it('starts over when the algorithm changes', async () => {
    const { user, router } = await openRun()
    await user.keyboard('{ArrowRight}{ArrowRight}')
    await user.click(screen.getByRole('button', { name: 'Algorithm: BFS' }))
    await user.click(await screen.findByRole('menuitemradio', { name: /^Depth-first search/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/graph/run/dfs'))
    // the new route renders after the URL changes
    await waitFor(() => expect(caption()).toHaveTextContent('Visit A and mark it visited'))
    // coming back starts over too
    await router.navigate(-1)
    await waitFor(() => expect(caption()).toHaveTextContent('Start at A'))
  })

  it('says where the reason is when the algorithm cannot run', async () => {
    renderApp('/graph/run/dijkstra')
    // the starter tree has no weights
    expect(await screen.findByText(/reason and its fixes are on the canvas/)).toBeInTheDocument()
  })

  it('offers no start node on an empty graph', async () => {
    const { store } = renderApp('/graph/run/bfs')
    await screen.findByRole('button', { name: /^Start node: / })
    act(() => {
      store.dispatch(
        graphLoaded({ kind: 'graph', directed: false, weighted: false, nodes: [], edges: [] }),
      )
    })
    const picker = await screen.findByRole('button', { name: 'Start node: no nodes yet' })
    expect(picker).toBeDisabled()
  })
})
