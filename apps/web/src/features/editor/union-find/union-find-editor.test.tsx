import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { unionFindOf } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { selectUnionFind } from '@/store/union-find'

const canvas = () => screen.getByRole('group', { name: 'Union-find canvas' })
const inspector = () => screen.getByRole('complementary')

describe('the union-find editor', () => {
  it('adds elements and joins two selected sets by rank', async () => {
    const { user, store } = renderApp('/union-find/build', { 'union-find': unionFindOf(2) })
    await screen.findByRole('group', { name: 'Union-find canvas' })
    await user.keyboard('n')
    expect(selectUnionFind(store.getState()).elements.map((e) => e.label)).toEqual(['A', 'B', 'C'])
    await user.click(within(canvas()).getByRole('button', { name: /^Element A/ }))
    await user.keyboard('{Shift>}')
    await user.click(within(canvas()).getByRole('button', { name: /^Element B/ }))
    await user.keyboard('{/Shift}')
    await user.keyboard('u')
    const uf = selectUnionFind(store.getState())
    expect(uf.parent['u1']).toBe('u2')
    expect(uf.rank['u2']).toBe(1)
  })

  it("shows an element's set and joins it with another from the inspector", async () => {
    const { user, store } = renderApp('/union-find/build', {
      'union-find': unionFindOf(3, [['A', 'B']]),
    })
    await screen.findByRole('group', { name: 'Union-find canvas' })
    await user.click(within(canvas()).getByRole('button', { name: /^Element A/ }))
    expect(within(inspector()).getByText('A, B')).toBeInTheDocument()
    // A has no children: it can go; B is its parent and can't
    expect(within(inspector()).getByRole('button', { name: 'Remove element' })).toBeEnabled()
    await user.click(within(inspector()).getByRole('button', { name: "Join with C's set" }))
    expect(selectUnionFind(store.getState()).parent['u3']).toBe('u2')
  })

  it('says so when the forest is empty', async () => {
    renderApp('/union-find/build', { 'union-find': unionFindOf(0) })
    await screen.findByRole('group', { name: 'Union-find canvas' })
    expect(
      screen.getByText('No elements yet. Press N, or Add element, to start.'),
    ).toBeInTheDocument()
  })

  it('shows no empty text once the forest has elements', async () => {
    renderApp('/union-find/build', { 'union-find': unionFindOf(3) })
    await screen.findByRole('group', { name: 'Union-find canvas' })
    expect(
      screen.queryByText('No elements yet. Press N, or Add element, to start.'),
    ).not.toBeInTheDocument()
  })
})
