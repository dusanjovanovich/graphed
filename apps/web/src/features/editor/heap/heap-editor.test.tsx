import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { heapOf, heapSpec, type Heap } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { selectHeap } from '@/store/heap'
import { paneToggled, selectPaneOpen } from '@/store/preferences'

const canvas = () => screen.getByRole('group', { name: 'Heap canvas' })
const array = () => screen.getByRole('list', { name: 'Array' })
const toolbar = () => screen.getByRole('group', { name: 'Commands' })
const command = (name: string) => within(toolbar()).getByRole('button', { name })
const inspector = () => screen.getByRole('complementary')

// the heap's Build, once its editor (which loads with the route) is there
async function openHeap(heap?: Heap) {
  const app = renderApp('/heap/build', heap ? { heap } : {})
  await screen.findByRole('group', { name: 'Heap canvas' })
  return app
}

describe('the heap editor', () => {
  it('shows the heap as a tree and as its array, and says it is in order', async () => {
    renderApp('/heap/build')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Build a heap' }),
    ).toBeInTheDocument()
    expect(within(canvas()).getAllByRole('button', { name: /^Node / })).toHaveLength(20)
    expect(within(array()).getAllByRole('button')).toHaveLength(20)
    expect(
      within(inspector()).getByText('Yes: every parent comes before its children'),
    ).toBeInTheDocument()
  })

  it('adds a key at the end, takes a typed key, and heapifies in one click', async () => {
    const { user, store } = await openHeap(heapOf('1 3 2'))
    await user.click(command('Add key'))
    // the new key's field has the cursor
    const field = within(inspector()).getByRole('textbox', { name: 'Key' })
    await waitFor(() => expect(field).toHaveFocus())
    await user.clear(field)
    await user.type(field, '0{Enter}')
    expect(heapSpec(selectHeap(store.getState()))).toBe('1 3 2 0')
    // 0 under 3 breaks the order: the banner says so, and H heapifies
    expect(screen.getByText('1 parent comes after its child')).toBeInTheDocument()
    await user.keyboard('h')
    expect(heapSpec(selectHeap(store.getState()))).toBe('0 1 2 3')
    expect(screen.queryByText('1 parent comes after its child')).not.toBeInTheDocument()
  })

  it('opens a closed pane for the new key', async () => {
    const { user, store } = await openHeap(heapOf('1 3 2'))
    store.dispatch(paneToggled())
    await user.click(command('Add key'))
    expect(selectPaneOpen(store.getState())).toBe(true)
    await waitFor(() =>
      expect(within(inspector()).getByRole('textbox', { name: 'Key' })).toHaveFocus(),
    )
  })

  it('selects from the array, removes a key, and switches to a max-heap', async () => {
    const { user, store } = await openHeap(heapOf('1 3 2'))
    await user.click(within(array()).getByRole('button', { name: '3, index 1' }))
    expect(within(canvas()).getByRole('button', { name: 'Node 3' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.keyboard('{Delete}')
    expect(heapSpec(selectHeap(store.getState()))).toBe('1 2')
    await user.click(within(inspector()).getByRole('radio', { name: 'Max-heap' }))
    expect(selectHeap(store.getState()).order).toBe('max')
    expect(within(inspector()).getByText('No: Heapify puts the array in order')).toBeInTheDocument()
    await user.click(command('Undo'))
    expect(selectHeap(store.getState()).order).toBe('min')
  })

  it('sets its order and arity from the palette', async () => {
    const { user, store } = await openHeap(heapOf('1 3 2'))
    expect(selectHeap(store.getState()).order).toBe('min')
    await user.keyboard('/')
    await user.click(await screen.findByRole('option', { name: /Switch min and max heap/ }))
    expect(selectHeap(store.getState()).order).toBe('max')
    await user.keyboard('/')
    await user.click(await screen.findByRole('option', { name: /Change heap arity/ }))
    expect(selectHeap(store.getState()).arity).toBe(3)
  })

  it('loads a random heap on R', async () => {
    const { user, store } = await openHeap(heapOf('1 3 2'))
    await user.keyboard('r')
    expect(heapSpec(selectHeap(store.getState()))).not.toBe('1 3 2')
  })

  it('edits a key on a double-click on its array cell', async () => {
    const { user } = await openHeap(heapOf('1 3 2'))
    await user.click(within(array()).getByRole('button', { name: /^3/ }))
    const field = () => within(inspector()).getByRole('textbox', { name: 'Key' })
    expect(field()).not.toHaveFocus()
    await user.dblClick(within(array()).getByRole('button', { name: /^3/ }))
    await waitFor(() => expect(field()).toHaveFocus())
  })
})
