import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { segmentTreeOf } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { caption, timeline } from '@/test/screen'
import { selectSegmentTree } from '@/store/segment-tree'

const toEnd = async (user: ReturnType<typeof renderApp>['user']) =>
  user.click(within(timeline()).getByRole('button', { name: 'Last step' }))

describe('segment trees in Run', () => {
  it('answers a typed range', async () => {
    const { user } = renderApp('/segment-tree/run/segtree-query', {
      'segment-tree': segmentTreeOf([5, 8, 6, 3, 2, 7]),
    })
    await screen.findByRole('group', { name: 'Playback' })
    const range = screen.getByRole('textbox', { name: 'Range' })
    await user.clear(range)
    await user.type(range, '1-4{Enter}')
    await toEnd(user)
    expect(caption()).toHaveTextContent('The sum of 1–4 is 19')
  })

  it('updates a value, then uses the values it ended with', async () => {
    const { user, store } = renderApp('/segment-tree/run/segtree-update', {
      'segment-tree': segmentTreeOf([5, 8, 6]),
    })
    await screen.findByRole('group', { name: 'Playback' })
    const update = screen.getByRole('textbox', { name: 'Index = value' })
    await user.clear(update)
    await user.type(update, '0=1{Enter}')
    await toEnd(user)
    expect(caption()).toHaveTextContent('Index 0 is 1; the root holds 15')
    await user.click(screen.getByRole('button', { name: 'Use these values' }))
    await waitFor(() => expect(selectSegmentTree(store.getState()).values).toEqual([1, 8, 6]))
  })
})
