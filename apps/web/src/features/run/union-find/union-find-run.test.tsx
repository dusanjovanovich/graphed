import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { unionFindOf } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { caption, timeline } from '@/test/screen'
import { selectUnionFind } from '@/store/union-find'

describe('union-find in Run', () => {
  it('compresses a path, then uses the forest it ended with', async () => {
    const chain = unionFindOf(4, [
      ['A', 'B'],
      ['C', 'D'],
      ['B', 'D'],
    ])
    const { user, store } = renderApp('/union-find/run/uf-find', { 'union-find': chain })
    await screen.findByRole('group', { name: 'Playback' })
    expect(screen.getByRole('textbox', { name: 'Elements' })).toHaveValue('A')
    await user.click(within(timeline()).getByRole('button', { name: 'Last step' }))
    expect(caption()).toHaveTextContent('Found the set of 1 element')
    await user.click(screen.getByRole('button', { name: 'Use this forest' }))
    await waitFor(() => expect(selectUnionFind(store.getState()).parent['u1']).toBe('u4'))
  })

  it('takes pairs typed by label', async () => {
    const { user } = renderApp('/union-find/run/uf-union', { 'union-find': unionFindOf(4) })
    await screen.findByRole('group', { name: 'Playback' })
    const pairs = screen.getByRole('textbox', { name: 'Pairs' })
    await user.clear(pairs)
    await user.type(pairs, 'a-b c-d a-c{Enter}')
    await user.click(within(timeline()).getByRole('button', { name: 'Last step' }))
    expect(caption()).toHaveTextContent('Joined 3 of 3 pairs: 1 set now')
  })
})
