import { act, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { graphOf } from '@graphed/engine'
import { graphLoaded, selectGraph } from '@/store/document'
import { renderApp } from '@/test/render-app'
import { canvas } from '@/test/screen'

const inspector = () => screen.getByRole('complementary')
const edge = (id: string) => canvas().querySelector(`[data-edge-id="${id}"]`)!
const shownWeights = () =>
  [...canvas().querySelectorAll('[data-edge-weight]')].map((w) => w.textContent)

function renderWeighted() {
  const app = renderApp()
  act(() => {
    app.store.dispatch(graphLoaded(graphOf('A-B:4 B-C:2')))
  })
  return app
}

describe('edge weights', () => {
  it('turns weights on with W and from the inspector, showing them on the canvas', async () => {
    const { user, store } = renderApp()
    expect(shownWeights()).toEqual([])
    await user.keyboard('w')
    expect(shownWeights()).toEqual(['1', '1', '1', '1', '1', '1'])
    expect(within(inspector()).getByRole('radio', { name: 'Weighted' })).toBeChecked()
    await user.click(within(inspector()).getByRole('radio', { name: 'Unweighted' }))
    expect(shownWeights()).toEqual([])
    expect(selectGraph(store.getState()).edges[0]?.weight).toBe(1)
  })

  it('edits a weight in place after a double-click', async () => {
    const { user } = renderWeighted()
    fireEvent.doubleClick(edge('e1'))
    const field = await screen.findByRole('textbox', { name: 'Weight of A–B' })
    await user.clear(field)
    await user.type(field, '5{Enter}')
    expect(shownWeights()).toEqual(['5', '2'])
    expect(screen.queryByRole('textbox', { name: /Weight of/ })).not.toBeInTheDocument()
  })

  it('opens the field with F2 on a selected edge, rejects junk and cancels on Escape', async () => {
    const { user } = renderWeighted()
    fireEvent.pointerDown(edge('e2'), { button: 0 })
    await user.keyboard('{F2}')
    const field = await screen.findByRole('textbox', { name: 'Weight of B–C' })
    await user.clear(field)
    await user.type(field, 'abc')
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a number')
    fireEvent.keyDown(field, { key: 'Escape' })
    fireEvent.blur(field)
    expect(shownWeights()).toEqual(['4', '2'])
  })

  it('edits the weight in the inspector', async () => {
    const { user } = renderWeighted()
    fireEvent.pointerDown(edge('e1'), { button: 0 })
    const field = within(inspector()).getByLabelText('Weight')
    expect(field).toHaveValue('4')
    await user.clear(field)
    await user.type(field, '-2.5{Enter}')
    expect(shownWeights()).toEqual(['-2.5', '2'])
  })

  it('switches weights from the inspector summary', async () => {
    const { user } = renderWeighted()
    await user.click(within(inspector()).getByRole('radio', { name: 'Unweighted' }))
    expect(shownWeights()).toEqual([])
  })
})
