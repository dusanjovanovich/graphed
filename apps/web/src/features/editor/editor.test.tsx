import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'

import { randomGraph } from '@graphed/engine'
import { graphLoaded } from '@/store/document'
import { singleKeysToggled } from '@/store/preferences'
import { describe, expect, it } from 'vitest'

import { renderApp } from '@/test/render-app'
import { canvas } from '@/test/screen'

const nodes = () => within(canvas()).queryAllByRole('button', { name: /^Node / })
const node = (label: string) =>
  within(canvas()).getByRole('button', { name: new RegExp(`^Node ${label},`) })
const edgeCount = () => canvas().querySelectorAll('[data-edge-id]').length
const toolbar = () => screen.getByRole('group', { name: 'Commands' })
const command = (name: string) => within(toolbar()).getByRole('button', { name })
const inspector = () => screen.getByRole('complementary')

describe('editor', () => {
  it('starts with the Tree preset and shows its counts', () => {
    renderApp()
    expect(nodes()).toHaveLength(7)
    expect(edgeCount()).toBe(6)
    expect(within(inspector()).getByText('7 nodes · 6 edges')).toBeInTheDocument()
  })

  it('adds nodes from the command bar and with N', async () => {
    const { user } = renderApp()
    await user.click(command('Add node'))
    expect(nodes()).toHaveLength(8)
    expect(node('H')).toHaveAttribute('aria-pressed', 'true')
    await user.keyboard('n')
    expect(nodes()).toHaveLength(9)
  })

  it('selects a node, deletes it with its edges, and undoes and redoes that', async () => {
    const { user } = renderApp()
    await user.click(node('B'))
    expect(node('B')).toHaveAttribute('aria-pressed', 'true')
    expect(within(inspector()).getByLabelText('Label')).toHaveValue('B')

    await user.keyboard('{Delete}')
    expect(nodes()).toHaveLength(6)
    expect(edgeCount()).toBe(3)

    await user.click(command('Undo'))
    expect(nodes()).toHaveLength(7)
    expect(edgeCount()).toBe(6)
    await user.click(command('Redo'))
    expect(nodes()).toHaveLength(6)
  })

  it('connects two nodes in connect mode', async () => {
    const { user } = renderApp()
    await user.click(command('Connect'))
    expect(command('Connect')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('pick the first node')

    await user.click(node('D'))
    expect(screen.getByRole('status')).toHaveTextContent('Connect from D')
    await user.click(node('G'))
    expect(edgeCount()).toBe(7)

    await user.keyboard('{Escape}')
    expect(command('Connect')).toHaveAttribute('aria-pressed', 'false')
  })

  it('connects with the keyboard: E, then Enter on two focused nodes', async () => {
    const { user } = renderApp()
    await user.keyboard('e')
    node('E').focus()
    await user.keyboard('{Enter}')
    node('F').focus()
    await user.keyboard('{Enter}')
    expect(edgeCount()).toBe(7)
  })

  it('loads a preset from the menu and can undo it', async () => {
    const { user } = renderApp()
    await user.click(command('Presets'))
    // the full-size presets come first, then the small ones
    const cycles = await screen.findAllByRole('menuitem', { name: 'Cycle' })
    expect(cycles).toHaveLength(2)
    await user.click(cycles[0]!)
    expect(nodes()).toHaveLength(18)
    await user.keyboard('{Meta>}z{/Meta}{Control>}z{/Control}')
    await user.click(command('Presets'))
    await user.click((await screen.findAllByRole('menuitem', { name: 'Cycle' }))[1]!)
    expect(nodes()).toHaveLength(6)
    expect(edgeCount()).toBe(6)
    await user.keyboard('{Meta>}z{/Meta}{Control>}z{/Control}')
    expect(nodes()).toHaveLength(7)
  })

  it('renames from the inspector and rejects a taken label', async () => {
    const { user } = renderApp()
    await user.click(node('C'))
    const field = within(inspector()).getByLabelText('Label')

    await user.clear(field)
    await user.type(field, 'A')
    expect(within(inspector()).getByRole('alert')).toHaveTextContent('already has this label')
    await user.keyboard('{Enter}')
    expect(node('C')).toBeInTheDocument()

    await user.clear(within(inspector()).getByLabelText('Label'))
    await user.type(within(inspector()).getByLabelText('Label'), 'x'.repeat(25))
    expect(within(inspector()).getByRole('alert')).toHaveTextContent('at most 24 characters')

    await user.clear(within(inspector()).getByLabelText('Label'))
    await user.type(within(inspector()).getByLabelText('Label'), 'Hub{Enter}')
    expect(node('Hub')).toBeInTheDocument()
  })

  it('renames in place with F2', async () => {
    const { user } = renderApp()
    node('G').focus()
    await user.keyboard('{F2}')
    const field = screen.getByRole('textbox', { name: 'Rename G' })
    await user.clear(field)
    await user.type(field, 'Goal{Enter}')
    expect(node('Goal')).toBeInTheDocument()
  })

  it('discards an in-place rename on Escape', async () => {
    const { user } = renderApp()
    node('G').focus()
    await user.keyboard('{F2}')
    const field = screen.getByRole('textbox', { name: 'Rename G' })
    await user.clear(field)
    await user.type(field, 'Nope')
    // the unmount that Escape causes blurs the field; that must not commit
    fireEvent.keyDown(field, { key: 'Escape' })
    fireEvent.blur(field)
    expect(node('G')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Rename G' })).not.toBeInTheDocument()
  })

  it('does not run shortcuts while typing in a field', async () => {
    const { user } = renderApp()
    await user.click(node('A'))
    const field = within(inspector()).getByLabelText('Label')
    await user.type(field, 'nnn')
    expect(nodes()).toHaveLength(7)
  })

  it('toggles direction, which adds arrowheads', async () => {
    const { user } = renderApp()
    expect(canvas().querySelector('[marker-end]')).toBeNull()
    await user.click(within(inspector()).getByRole('radio', { name: 'Directed' }))
    expect(canvas().querySelectorAll('[marker-end]')).toHaveLength(6)
    expect(within(inspector()).getByRole('radio', { name: 'Directed' })).toBeChecked()
    await user.keyboard('d')
    expect(canvas().querySelector('[marker-end]')).toBeNull()
  })

  it('generates a random graph with R', async () => {
    const { user } = renderApp()
    await user.keyboard('r')
    expect(nodes()).toHaveLength(24)
    expect(screen.queryByRole('button', { name: /^Node X,/ })).toBeInTheDocument()
  })

  it('locks editing outside the Build view', async () => {
    const { user } = renderApp()
    await user.click(screen.getAllByRole('link', { name: 'Run' })[0]!)
    // the Run view is loaded on first use; Build stays on screen until then
    await screen.findByRole('button', { name: 'Algorithm: BFS' })
    await user.keyboard('n')
    expect(nodes()).toHaveLength(0) // read-only canvas: nodes aren't buttons
    expect(canvas().querySelectorAll('[data-node-id]')).toHaveLength(7)
    // a disabled command leaves its key alone, so other views can use it
    expect(fireEvent.keyDown(window, { key: 'r' })).toBe(true)
  })
})

describe('editor gestures and details', () => {
  const edge = (id: string) => canvas().querySelector(`[data-edge-id="${id}"]`)!

  it('selects an edge and shows its details, including loops and parallels', async () => {
    const { user, store } = renderApp()
    await user.click(command('Presets'))
    await user.click(await screen.findByRole('menuitem', { name: 'Self-loops and parallel edges' }))
    // e2 is a second A–B edge; e3 is B's self-loop
    fireEvent.pointerDown(edge('e2'), { button: 0 })
    expect(store.getState().editor.selection).toEqual(['e2'])
    expect(within(inspector()).getByText('A – B')).toBeInTheDocument()
    expect(within(inspector()).getByText('2 parallel edges')).toBeInTheDocument()

    fireEvent.pointerDown(edge('e3'), { button: 0 })
    expect(within(inspector()).getByText('Self-loop')).toBeInTheDocument()
  })

  // the middle button pans; the right one pans or opens the context menu
  it('only selects and drags a node with the primary button', () => {
    const { store } = renderApp()
    fireEvent.pointerDown(node('B'), { button: 1, pointerId: 1 })
    fireEvent.pointerUp(window, { button: 1, pointerId: 1 })
    expect(store.getState().editor.selection).toEqual([])
    fireEvent.pointerDown(node('B'), { button: 0, pointerId: 1 })
    fireEvent.pointerUp(window, { button: 0, pointerId: 1 })
    expect(store.getState().editor.selection).toEqual(['n2'])
  })

  it('adds to the selection with Shift and deletes everything selected', async () => {
    const { user } = renderApp()
    await user.click(node('D'))
    await user.keyboard('{Shift>}')
    await user.click(node('E'))
    await user.keyboard('{/Shift}')
    expect(within(inspector()).getByText('2 items selected')).toBeInTheDocument()
    await user.click(within(inspector()).getByRole('button', { name: /Delete selected/ }))
    expect(nodes()).toHaveLength(5)
  })

  it('nudges a focused node with Alt and an arrow key, which pins it', async () => {
    const { user } = renderApp()
    await user.click(node('A'))
    node('A').focus()
    await user.keyboard('{Alt>}{ArrowRight}{ArrowDown}{/Alt}')
    expect(within(inspector()).getByText('Pinned')).toBeInTheDocument()
    await user.click(within(inspector()).getByRole('button', { name: 'Release pin' }))
    expect(within(inspector()).getByText('Free (physics)')).toBeInTheDocument()
  })

  it('leaves one-character keys alone once they are switched off, and keeps the rest', async () => {
    const { user, store } = renderApp()
    store.dispatch(singleKeysToggled())
    const before = nodes().length
    await user.keyboard('n')
    expect(nodes()).toHaveLength(before)
    // a named key still acts
    await user.click(node('A'))
    await user.keyboard('{Delete}')
    expect(nodes()).toHaveLength(before - 1)
  })

  it('is one Tab stop, and a plain arrow key moves nothing', async () => {
    const { user } = renderApp()
    expect(nodes().filter((el) => el.getAttribute('tabindex') === '0')).toHaveLength(1)
    await user.click(node('A'))
    node('A').focus()
    await user.keyboard('{ArrowRight}')
    expect(within(inspector()).getByText('Free (physics)')).toBeInTheDocument()
  })

  it('clears the selection on a background click and adds a node on double-click', async () => {
    const { user, store } = renderApp()
    await user.click(node('A'))
    fireEvent.click(canvas())
    expect(store.getState().editor.selection).toEqual([])
    fireEvent.doubleClick(canvas())
    expect(nodes()).toHaveLength(8)
  })

  it('cancels the pending source when clicking the background in connect mode', async () => {
    const { user, store } = renderApp()
    await user.keyboard('e')
    await user.click(node('A'))
    expect(store.getState().editor.interaction).toEqual({ kind: 'connect', from: 'n1' })
    fireEvent.click(canvas())
    expect(store.getState().editor.interaction).toEqual({ kind: 'connect', from: null })
  })

  it('warns when the graph gets very large', () => {
    const { store } = renderApp()
    act(() => {
      store.dispatch(graphLoaded(randomGraph(1, { nodes: 101, density: 0 })))
    })
    expect(within(inspector()).getByText(/More than 100 nodes/)).toBeInTheDocument()
  })
})

describe('editor pointer gestures', () => {
  const pointer = (type: string, target: Element | Window, x: number, y: number) =>
    fireEvent(
      target,
      new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x, clientY: y }),
    )

  it('draws an edge by dragging the handle onto another node', () => {
    renderApp()
    const before = edgeCount()
    const a = node('A')
    const d = node('D')
    // where the drag ends, the canvas looks for the node under the pointer
    const elementFromPoint = document.elementFromPoint
    document.elementFromPoint = () => d
    try {
      pointer('pointerdown', a.querySelector('[data-handle]')!, 0, 0)
      pointer('pointermove', window, 40, 40)
      pointer('pointerup', window, 80, 80)
    } finally {
      document.elementFromPoint = elementFromPoint
    }
    expect(edgeCount()).toBe(before + 1)
  })

  it('drags a node to move it, and a click without movement selects it', async () => {
    const { store } = renderApp()
    const b = node('B')
    pointer('pointerdown', b, 0, 0)
    pointer('pointerup', window, 1, 1)
    expect(store.getState().editor.selection).toEqual(['n2'])

    pointer('pointerdown', b, 0, 0)
    pointer('pointermove', window, 50, 50)
    pointer('pointerup', window, 50, 50)
    // painted on the next animation frame
    await waitFor(() => expect(b.dataset['pinned']).toBe('true'))
  })
})
