import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { btreeFromKeys, btreeOf, btreeSpec, type Btree } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { selectBtree } from '@/store/btree'
import { paneToggled, selectPaneOpen } from '@/store/preferences'

const canvas = () => screen.getByRole('group', { name: 'B-tree canvas' })
const toolbar = () => screen.getByRole('group', { name: 'Commands' })
const command = (name: string) => within(toolbar()).getByRole('button', { name })
const inspector = () => screen.getByRole('complementary')

// the B-tree's Build, once its editor (which loads with the route) is there
async function openBtree(btree?: Btree) {
  const app = renderApp('/btree/build', btree ? { btree } : {})
  await screen.findByRole('group', { name: 'B-tree canvas' })
  return app
}

describe('the B-tree editor', () => {
  it('changes its order from the palette', async () => {
    const { user, store } = await openBtree(btreeOf('[5]([1,3],[7,9])'))
    expect(selectBtree(store.getState()).order).toBe(3)
    await user.keyboard('/')
    await user.click(await screen.findByRole('option', { name: /Change B-tree order/ }))
    expect(selectBtree(store.getState()).order).not.toBe(3)
  })

  it('shows each node as its keys, and the tree as a whole in the inspector', async () => {
    await openBtree(btreeOf('[5]([1,3],[7,9])'))
    expect(screen.getByRole('heading', { level: 1, name: 'Build a B-tree' })).toBeInTheDocument()
    expect(within(canvas()).getByRole('button', { name: /^Node 1 · 3/ })).toBeInTheDocument()
    expect(within(inspector()).getByRole('radio', { name: '3' })).toBeChecked()
  })

  it('inserts typed keys one after another, splitting a full leaf', async () => {
    const { user, store } = await openBtree(btreeOf('[5]([1,3],[7,9])'))
    // N puts the cursor in the field for a key to insert
    await user.keyboard('n')
    const field = within(inspector()).getByRole('textbox', { name: 'Insert a key' })
    await waitFor(() => expect(field).toHaveFocus())
    await user.type(field, '2{Enter}')
    // 1 2 3 is one key too many: 2 goes up beside 5
    expect(btreeSpec(selectBtree(store.getState()))).toBe('[2,5]([1],[3],[7,9])')
    expect(field).toHaveValue('')
    await user.type(field, '1')
    expect(within(inspector()).getByText('That key is in the tree already.')).toBeInTheDocument()
    await user.keyboard('{Enter}')
    expect(btreeSpec(selectBtree(store.getState()))).toBe('[2,5]([1],[3],[7,9])')
  })

  it('opens a closed pane for the key to insert', async () => {
    const { user, store } = await openBtree(btreeOf('[5]'))
    store.dispatch(paneToggled())
    expect(selectPaneOpen(store.getState())).toBe(false)
    await user.keyboard('n')
    expect(selectPaneOpen(store.getState())).toBe(true)
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Insert a key' })).toHaveFocus())
  })

  it("deletes a node's keys, borrowing to keep it full enough, and rebuilds for another order", async () => {
    const { user, store } = await openBtree(btreeOf('[5]([1,3],[7,9])'))
    await user.click(within(canvas()).getByRole('button', { name: /^Node 7 · 9/ }))
    await user.keyboard('{Delete}')
    // the right leaf, left empty, borrows 3 through the root
    expect(btreeSpec(selectBtree(store.getState()))).toBe('[3]([1],[5])')
    await user.click(within(inspector()).getByRole('radio', { name: '4' }))
    expect(btreeSpec(selectBtree(store.getState()))).toBe('[1,3,5]')
    expect(selectBtree(store.getState()).order).toBe(4)
    await user.click(command('Undo'))
    expect(selectBtree(store.getState()).order).toBe(3)
  })

  it('deletes one key from the selected node', async () => {
    const { user, store } = await openBtree(btreeOf('[5]([1,3],[7,9])'))
    await user.click(within(canvas()).getByRole('button', { name: /^Node 1 · 3/ }))
    await user.click(within(inspector()).getByRole('button', { name: 'Delete 3' }))
    expect(btreeSpec(selectBtree(store.getState()))).toBe('[5]([1],[7,9])')
  })

  it('disables the key field and says why when it is full', async () => {
    await openBtree(btreeFromKeys(Array.from({ length: 63 }, (_, i) => i + 1)))
    expect(within(inspector()).getByRole('textbox', { name: 'Insert a key' })).toBeDisabled()
    // said once, by the summary, not again under the field
    expect(within(inspector()).getAllByText('This B-tree is full: 63 keys at most.')).toHaveLength(
      1,
    )
  })
})
