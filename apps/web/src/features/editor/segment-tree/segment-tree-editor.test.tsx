import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { segmentTreeOf } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { selectSegmentTree } from '@/store/segment-tree'

const array = () => screen.getByRole('list', { name: 'Values' })
const inspector = () => screen.getByRole('complementary')

describe('the segment tree editor', () => {
  it('changes its aggregate from the palette', async () => {
    const { user, store } = renderApp('/segment-tree/build', {
      'segment-tree': segmentTreeOf([5, 8, 6]),
    })
    await screen.findByRole('group', { name: 'Segment tree canvas' })
    await user.keyboard('/')
    await user.click(await screen.findByRole('option', { name: /Change segment tree aggregate/ }))
    expect(selectSegmentTree(store.getState()).aggregate).toBe('min')
  })

  it('shows the tree over its values and edits one in place', async () => {
    const { user, store } = renderApp('/segment-tree/build', {
      'segment-tree': segmentTreeOf([5, 8, 6]),
    })
    await screen.findByRole('group', { name: 'Segment tree canvas' })
    expect(within(inspector()).getByText('19')).toBeInTheDocument()
    // a click selects the value; a double-click puts the cursor in its field
    await user.click(within(array()).getByRole('button', { name: '8, index 1' }))
    const field = () => within(inspector()).getByRole('textbox', { name: 'Value' })
    expect(field()).not.toHaveFocus()
    await user.dblClick(within(array()).getByRole('button', { name: '8, index 1' }))
    await waitFor(() => expect(field()).toHaveFocus())
    await user.clear(field())
    await user.type(field(), '1{Enter}')
    expect(selectSegmentTree(store.getState()).values).toEqual([5, 1, 6])
  })

  it('adds a value and switches the tree to minimums', async () => {
    const { user, store } = renderApp('/segment-tree/build', {
      'segment-tree': segmentTreeOf([5, 8]),
    })
    await screen.findByRole('group', { name: 'Segment tree canvas' })
    await user.keyboard('n')
    expect(selectSegmentTree(store.getState()).values).toEqual([5, 8, 8])
    await user.keyboard('{Escape}')
    await user.click(within(inspector()).getByRole('radio', { name: 'Min' }))
    expect(selectSegmentTree(store.getState()).aggregate).toBe('min')
  })
})
