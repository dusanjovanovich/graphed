import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { btreeOf, graphOf } from '@graphed/engine'
import { toFile } from '@/features/share'
import { selectGraph } from '@/store/document'
import { renderApp } from '@/test/render-app'

const labels = (graph: ReturnType<typeof selectGraph>) => graph.nodes.map((n) => n.label)

async function openImport() {
  const app = renderApp('/graph/build')
  await app.user.click(screen.getByRole('button', { name: 'Import' }))
  const dialog = await screen.findByRole('dialog', { name: 'Import a graph' })
  const text = await within(dialog).findByRole('textbox', { name: 'Graph' })
  return { ...app, dialog, text }
}

describe('importing', () => {
  it('reads a pasted edge list, says what it is and replaces the graph', async () => {
    const { user, store, dialog, text } = await openImport()
    const before = selectGraph(store.getState())
    await user.click(text)
    await user.paste('X -> Y 3\nY -> Z\nW')
    expect(await within(dialog).findByText('4 nodes, 2 edges · Directed · Weighted')).toBeVisible()
    await user.click(within(dialog).getByRole('button', { name: 'Import' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const graph = selectGraph(store.getState())
    expect(labels(graph)).toEqual(['X', 'Y', 'Z', 'W'])
    expect(graph.edges.map((e) => e.weight)).toEqual([3, 1])
    // undo brings the old graph back
    await user.keyboard('{Control>}z{/Control}')
    expect(selectGraph(store.getState())).toEqual(before)
  })

  it('detects a matrix, and the format can be picked by hand', async () => {
    const { user, dialog, text } = await openImport()
    await user.click(text)
    await user.paste('0 1 0\n1 0 1\n0 1 0')
    expect(await within(dialog).findByText('3 nodes, 2 edges · Undirected')).toBeVisible()
    await user.click(within(dialog).getByRole('radio', { name: 'Edge list' }))
    // read as edges instead: 0-1 (weight 0), 1-0 (weight 1), 0-1 (weight 0)
    expect(
      await within(dialog).findByText('2 nodes, 3 edges · Undirected · Weighted'),
    ).toBeVisible()
  })

  it('shows a problem with its line and keeps Import off', async () => {
    const { user, dialog, text } = await openImport()
    await user.click(text)
    await user.paste('A B\nA B nine')
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Line 2: "nine" is not a weight',
    )
    expect(within(dialog).getByRole('button', { name: 'Import' })).toBeDisabled()
  })

  it('opens a Graphed JSON file with its layout', async () => {
    const { user, store, dialog } = await openImport()
    const graph = graphOf('P-Q:2')
    const json = toFile({
      document: { kind: 'graph', structure: graph },
      positions: new Map([['n1', { x: 5, y: 6 }]]),
    })
    const input = dialog.querySelector('input[type="file"]')
    if (!(input instanceof HTMLInputElement)) throw new Error('no file input')
    await user.upload(input, new File([json], 'graph.json', { type: 'application/json' }))
    expect(await within(dialog).findByText('2 nodes, 1 edge · Undirected · Weighted')).toBeVisible()
    await user.click(within(dialog).getByRole('button', { name: 'Import' }))
    await waitFor(() => expect(selectGraph(store.getState())).toEqual(graph))
    await waitFor(() =>
      expect(document.querySelector('[data-node-id="n1"]')?.getAttribute('transform')).toBe(
        'translate(5.0 6.0)',
      ),
    )
  })

  it("refuses another structure's file", async () => {
    const { user, dialog } = await openImport()
    const json = toFile({
      document: { kind: 'btree', structure: btreeOf('[5]([1],[9])') },
      positions: new Map(),
    })
    const input = dialog.querySelector('input[type="file"]')
    if (!(input instanceof HTMLInputElement)) throw new Error('no file input')
    await user.upload(input, new File([json], 'btree.json', { type: 'application/json' }))
    expect(await within(dialog).findByText(/^Not a Graphed JSON file/)).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Import' })).toBeDisabled()
  })

  it('refuses a file too large to import without reading it', async () => {
    const { user, dialog } = await openImport()
    const input = dialog.querySelector('input[type="file"]')
    if (!(input instanceof HTMLInputElement)) throw new Error('no file input')
    const big = new File(['A B\n'.repeat(60_000)], 'big.txt', { type: 'text/plain' })
    await user.upload(input, big)
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('too large to import')
    expect(within(dialog).getByRole('button', { name: 'Import' })).toBeDisabled()
  })

  it('refuses pasted text too long to import, JSON too, before reading it', async () => {
    const { user, dialog, text } = await openImport()
    await user.click(text)
    await user.paste(`{"v":1,${' '.repeat(200_001)}}`)
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/^Too large/)
    expect(within(dialog).getByRole('button', { name: 'Import' })).toBeDisabled()
  })

  it('opens with I and closes with Escape without changes', async () => {
    const { user, store } = renderApp('/graph/build')
    const before = selectGraph(store.getState())
    act(() => (document.activeElement as HTMLElement | null)?.blur())
    await user.keyboard('i')
    const dialog = await screen.findByRole('dialog', { name: 'Import a graph' })
    await user.type(await within(dialog).findByRole('textbox'), 'A B')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(selectGraph(store.getState())).toBe(before)
  })
})
