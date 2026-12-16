import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { algorithmKeys, registry } from '@graphed/engine'
import { engineText } from '@/i18n'
import { renderApp } from '@/test/render-app'

describe('the C++ page', () => {
  it('reads as a note, with every algorithm at its own anchor', async () => {
    renderApp('/tree/learn/cpp')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Build a binary search tree in C++' }),
    ).toBeVisible()
    expect(await screen.findByRole('heading', { level: 2, name: 'The node' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Your turn' })).toBeVisible()
    for (const algorithm of registry.algorithmsFor('tree')) {
      const name = engineText(algorithmKeys.name(algorithm))
      expect(screen.getByRole('heading', { level: 3, name })).toHaveAttribute('id', algorithm.id)
    }
    // a member function says which class it is in
    expect(screen.getAllByText('in class avlTree').length).toBeGreaterThan(0)
    // each with a way to watch it run
    const runs = screen.getAllByRole('link', { name: 'See it run' })
    const hrefs = new Set(runs.map((link) => link.getAttribute('href')))
    expect(hrefs).toEqual(new Set(registry.algorithmsFor('tree').map((a) => `/tree/run/${a.id}`)))
  })

  it('opens at the top for a malformed section in the address', async () => {
    renderApp('/tree/learn/cpp#%E0%A4%A')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Build a binary search tree in C++' }),
    ).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Something went wrong' })).toBeNull()
  })

  it('shows a piece of a header, numbered as in the file and moved left', async () => {
    renderApp('/btree/learn/cpp')
    // bTree.h lines 105 to 118: search, a member of the class
    const code = await screen.findByRole('list', { name: 'bTree.h 105–118 · in class bTree' })
    const numbers = [...code.querySelectorAll('[data-slot=code-listing-number]')]
    expect(numbers.map((n) => n.textContent)).toEqual(
      Array.from({ length: 14 }, (_, i) => String(105 + i)),
    )
    // the class's indentation is left out
    const lines = [...code.querySelectorAll('[data-slot=code-listing-line]')]
    expect(lines[2]?.textContent).toMatch(/^\s*107\s*bTreeNode<type>\* search/)
  })

  it('is the last item of the notes’ nav, and "On this page" lists both levels', async () => {
    renderApp('/btree/learn/cpp')
    const nav = await screen.findByRole('navigation', { name: 'Algorithms' })
    expect(within(nav).getByRole('link', { name: 'Build it in C++' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    const toc = await screen.findByRole('navigation', { name: 'On this page' })
    expect(within(toc).getByRole('link', { name: 'The node' })).toHaveAttribute('data-level', '2')
    expect(within(toc).getByRole('link', { name: 'Insert into a B-tree' })).toHaveAttribute(
      'href',
      '#btree-insert',
    )
    expect(within(toc).getByRole('link', { name: 'Insert into a B-tree' })).toHaveAttribute(
      'data-level',
      '3',
    )
  })

  it('is linked from each algorithm’s note, at its section', async () => {
    const { router } = renderApp('/graph/learn/dfs')
    const link = await screen.findByRole('link', { name: 'The full C++ implementation' })
    expect(link).toHaveAttribute('href', '/graph/learn/cpp#dfs')
    await act(() => router.navigate('/graph/learn/cpp#dfs'))
    await waitFor(() =>
      expect(document.getElementById('dfs')).toHaveTextContent('Depth-first search'),
    )
  })

  it('keeps the page when another structure is picked', async () => {
    renderApp('/heap/learn/cpp')
    const rail = await screen.findByRole('navigation', { name: 'Structures' })
    expect(within(rail).getByRole('link', { name: 'Trie' })).toHaveAttribute(
      'href',
      '/trie/learn/cpp',
    )
  })

  it('offers its starter to copy, after the lead and at "Your turn"', async () => {
    renderApp('/trie/learn/cpp')
    expect(await screen.findByRole('heading', { level: 2, name: 'Your turn' })).toBeVisible()
    expect(screen.getAllByText('Copy the starter')).toHaveLength(2)
  })
})
