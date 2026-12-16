import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { btreeOf, btreeSpec, emptyBtree } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { caption, timeline } from '@/test/screen'
import { selectBtree } from '@/store/btree'

const toEnd = async (user: ReturnType<typeof renderApp>['user']) =>
  user.click(within(timeline()).getByRole('button', { name: 'Last step' }))

describe('B-trees in Run', () => {
  it('inserts the typed keys, then uses the tree it ended with', async () => {
    const { user, store } = renderApp('/btree/run/btree-insert', {
      btree: btreeOf('[5]([1,3],[7,9])'),
    })
    await screen.findByRole('group', { name: 'Playback' })
    const keys = screen.getByRole('textbox', { name: 'Keys' })
    await user.clear(keys)
    await user.type(keys, '2{Enter}')
    await toEnd(user)
    expect(caption()).toHaveTextContent('Inserted 1 of 1 key')
    await user.click(screen.getByRole('button', { name: 'Use this tree' }))
    await waitFor(() =>
      expect(btreeSpec(selectBtree(store.getState()))).toBe('[2,5]([1],[3],[7,9])'),
    )
  })

  it("says an empty tree can't be searched", async () => {
    renderApp('/btree/run/btree-search', { btree: emptyBtree() })
    expect(await screen.findByText('Insert a key first')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Use an example tree' })).toBeInTheDocument()
  })
})
