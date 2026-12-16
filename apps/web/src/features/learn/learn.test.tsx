import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { graphPresets, registry } from '@graphed/engine'
import { changeLocale } from '@/i18n'
import { selectGraph } from '@/store/document'
import { renderApp } from '@/test/render-app'

import { hasNote } from '@/features/note'

describe('learn', () => {
  it('has a note for every algorithm in every language', () => {
    const missing = registry.all.flatMap((a) =>
      ['en', 'de', 'sr-Latn', 'sr-Cyrl']
        .filter((l) => !hasNote(a.id, l))
        .map((l) => `${a.id}.${l}`),
    )
    expect(missing).toEqual([])
  })

  it('shows the note, its cost and the code', async () => {
    renderApp('/graph/learn/dijkstra')
    expect(
      await screen.findByRole('heading', { level: 1, name: "Dijkstra's shortest paths" }),
    ).toBeVisible()
    expect(await screen.findByText(/finds the cheapest path/)).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Watch out' })).toBeVisible()
    expect(screen.getByText('O((V + E) log V)')).toBeVisible()
    expect(screen.getByRole('radio', { name: 'Pseudocode' })).toBeChecked()
    expect(screen.getByText('return dist and prev')).toBeVisible()
  })

  it('lays the notes out like documentation: a nav, sections, a way on', async () => {
    const { user, router } = renderApp('/graph/learn/bfs')
    await screen.findByText(/explores a graph in rings/)
    const nav = screen.getByRole('navigation', { name: 'Algorithms' })
    expect(within(nav).getByRole('link', { name: 'BFS' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('heading', { name: 'Traversal' })).toBeInTheDocument()
    // "On this page" lists the note's sections, linked by anchor
    const toc = await screen.findByRole('navigation', { name: 'On this page' })
    expect(within(toc).getByRole('link', { name: 'How it works' })).toHaveAttribute(
      'href',
      '#how-it-works',
    )
    expect(screen.getByRole('link', { name: /Run it on your graph/ })).toHaveAttribute(
      'href',
      '/graph/run/bfs',
    )
    await user.click(screen.getByRole('link', { name: /Next.*Depth-first search/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/graph/learn/dfs'))
  })

  it('follows the language', async () => {
    renderApp('/graph/learn/bfs')
    await screen.findByText(/explores a graph in rings/)
    await changeLocale('de')
    expect(await screen.findByText(/erkundet einen Graphen in Ringen/)).toBeVisible()
  })

  it('tries the algorithm on its example graph', async () => {
    const { user, store, router } = renderApp('/graph/learn/kruskal')
    await user.click(await screen.findByRole('button', { name: 'Try it on the Weighted graph' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/graph/run/kruskal'))
    const weighted = graphPresets.find((p) => p.id === 'weighted')!.build()
    expect(selectGraph(store.getState())).toEqual(weighted)
  })
})
