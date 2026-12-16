import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { graphOf, graphPresets } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { caption, openRun, pane, timeline } from '@/test/screen'

const preset = (id: string) => graphPresets.find((p) => p.id === id)!.build()
const badge = (id: string) => document.querySelector(`[data-badge-for="${id}"]`)?.textContent

const toEnd = async (user: ReturnType<typeof renderApp>['user']) =>
  user.click(within(timeline()).getByRole('button', { name: 'Last step' }))

describe('the weighted and directed algorithms', () => {
  it('runs Dijkstra to the shortest distances', async () => {
    const { user } = await openRun('/graph/run/dijkstra', preset('weighted'))
    expect(caption()).toHaveTextContent('Start at A: its distance is 0')
    await toEnd(user)
    expect(caption()).toHaveTextContent('Shortest distances to every node (6) found')
    expect(['n1', 'n2', 'n3', 'n4', 'n5', 'n6'].map(badge)).toEqual(['0', '4', '2', '9', '5', '20'])
  })

  it('explains why Dijkstra cannot run on an unweighted graph, and fixes it in one click', async () => {
    const { user } = renderApp('/graph/run/dijkstra')
    expect(await screen.findByText('Every edge needs a weight')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit the graph' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Use an example graph' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Make it weighted' }))
    expect(await screen.findByRole('status', { name: 'Current step' })).toBeInTheDocument()
  })

  it('offers an example graph when no single change helps', async () => {
    const { user } = await openRun('/graph/run/topo', graphOf('A-B B-A'))
    await user.click(await screen.findByRole('button', { name: 'Use an example graph' }))
    expect(await screen.findByRole('status', { name: 'Current step' })).toBeInTheDocument()
  })

  it('reports the cycle in a topological sort', async () => {
    const { user } = await openRun('/graph/run/topo', graphOf('A-B B-C C-B', { directed: true }))
    await toEnd(user)
    expect(caption()).toHaveTextContent('No topological order: 2 of 3 nodes')
    expect(within(pane()).getByText('Left out')).toBeInTheDocument()
  })

  it('shows Kruskal merging sets', async () => {
    const { user } = await openRun('/graph/run/kruskal', preset('weighted'))
    expect(within(pane()).getByRole('list', { name: 'Sets' })).toBeInTheDocument()
    await user.keyboard('{ArrowRight}')
    expect(caption()).toHaveTextContent('Add A–C: it joins the sets of A and C')
    expect(within(pane()).getByText('Sets: {A}, {C} merged into {A, C}')).toBeInTheDocument()
    await toEnd(user)
    expect(caption()).toHaveTextContent('total weight 24')
  })

  it('switches algorithms from the grouped menu, which says what each costs', async () => {
    const { user, router } = await openRun('/graph/run/bfs', preset('weighted'))
    await user.click(screen.getByRole('button', { name: 'Algorithm: BFS' }))
    await user.click(
      await screen.findByRole('menuitemradio', { name: /^Prim's minimum spanning tree/ }),
    )
    await waitFor(() => expect(router.state.location.pathname).toBe('/graph/run/prim'))
    await waitFor(() => expect(caption()).toHaveTextContent('Start the tree at A'))
  })
})
