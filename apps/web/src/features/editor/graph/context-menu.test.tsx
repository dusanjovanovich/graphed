import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { selectGraph } from '@/store/document'
import { renderApp } from '@/test/render-app'
import { canvas } from '@/test/screen'

const node = (label: string) =>
  within(canvas()).getByRole('button', { name: new RegExp(`^Node ${label},`) })
const menu = () => screen.findByRole('menu', { name: 'Canvas menu' })

// a right press and release; `moved` pixels apart
function rightClick(target: Element, moved = 0) {
  fireEvent.pointerDown(target, { button: 2, clientX: 100, clientY: 100 })
  fireEvent.contextMenu(target, { button: 2, clientX: 100, clientY: 100 })
  fireEvent.pointerUp(target, { button: 2, clientX: 100 + moved, clientY: 100 })
}

describe('the canvas context menu', () => {
  it('acts on the node it was opened on: deletes it, and undo brings it back', async () => {
    const { user, store } = renderApp('/graph/build')
    rightClick(node('B'))
    const items = await menu()
    expect(store.getState().editor.selection).toEqual(['n2'])
    for (const name of ['Rename', 'Connect from here', 'Pin in place'])
      expect(within(items).getByRole('menuitem', { name })).toBeInTheDocument()
    await user.click(within(items).getByRole('menuitem', { name: /Delete/ }))
    expect(selectGraph(store.getState()).nodes.map((n) => n.label)).not.toContain('B')
    await user.keyboard('{Control>}z{/Control}')
    expect(selectGraph(store.getState()).nodes.map((n) => n.label)).toContain('B')
  })

  it('adds a node where empty canvas was clicked', async () => {
    const { user, store } = renderApp('/graph/build')
    const before = selectGraph(store.getState()).nodes.length
    rightClick(canvas())
    await user.click(within(await menu()).getByRole('menuitem', { name: /Add node here/ }))
    expect(selectGraph(store.getState()).nodes).toHaveLength(before + 1)
  })

  it('opens on a long press or the menu key, and not after a right-drag', async () => {
    renderApp('/graph/build')
    rightClick(canvas(), 40)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    // a long press or the keyboard fire contextmenu without the right button
    fireEvent.contextMenu(node('C'), { button: 0 })
    expect(within(await menu()).getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument()
  })

  it('renames from the menu', async () => {
    const { user } = renderApp('/graph/build')
    rightClick(node('D'))
    await user.click(within(await menu()).getByRole('menuitem', { name: 'Rename' }))
    const field = await screen.findByRole('textbox', { name: 'Rename D' })
    await user.clear(field)
    await user.type(field, 'Hub{Enter}')
    await waitFor(() => expect(node('Hub')).toBeInTheDocument())
  })

  it('starts the algorithm at a node in Run', { timeout: 10_000 }, async () => {
    const { user, store } = renderApp('/graph/run/bfs')
    // Run's nodes aren't buttons: the canvas is view-only there
    const target = await waitFor(
      () => {
        const found = document.querySelector('[data-node-id="n3"]')
        if (!found) throw new Error('Run has not loaded yet')
        return found
      },
      { timeout: 5000 },
    )
    rightClick(target)
    await user.click(within(await menu()).getByRole('menuitem', { name: 'Start here' }))
    expect(store.getState().player.options['bfs']).toEqual({ start: 'n3' })
  })
})
