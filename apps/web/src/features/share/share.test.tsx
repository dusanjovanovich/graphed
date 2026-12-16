import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { graphOf } from '@graphed/engine'
import { selectGraph } from '@/store/document'
import { renderApp } from '@/test/render-app'

import { encodeShare } from './codec'
import { fromFile } from './file'
import { caption } from '@/test/screen'

const graph = graphOf('P-Q Q-R R-S')
const positions = new Map([
  ['n1', { x: 0, y: 0 }],
  ['n2', { x: 100, y: 0 }],
  ['n3', { x: 100, y: 100 }],
  ['n4', { x: 0, y: 100 }],
])

describe('share links', () => {
  it('open the shared graph at its layout and step, then drop the hash', async () => {
    const run = { algorithm: 'bfs', options: { start: 'n2' }, step: 2 }
    const hash = await encodeShare({
      document: { kind: 'graph', structure: graph },
      positions,
      run,
    })
    const { store, router } = renderApp(`/graph/run/bfs#${hash}`)
    // the Run route and the link's code load lazily, which is slow when
    // every package's tests run at once
    const slow = { timeout: 5000 }
    await waitFor(() => expect(router.state.location.hash).toBe(''), slow)
    expect(selectGraph(store.getState())).toEqual(graph)
    expect(router.state.location.pathname).toBe('/graph/run/bfs')
    await waitFor(() => expect(caption()).toHaveTextContent('Dequeue Q'), slow)
    const node = document.querySelector('[data-node-id="n3"]')
    expect(node?.getAttribute('transform')).toBe('translate(100.0 100.0)')
  })

  it("place a graph link's positions on the graph's canvas when another structure shows", async () => {
    const hash = await encodeShare({ document: { kind: 'graph', structure: graph }, positions })
    const { router } = renderApp(`/tree/build#${hash}`)
    const slow = { timeout: 5000 }
    await waitFor(() => expect(router.state.location.pathname).toBe('/graph/build'), slow)
    await waitFor(() => expect(router.state.location.hash).toBe(''), slow)
    await waitFor(() => {
      const node = document.querySelector('[data-node-id="n3"]')
      expect(node?.getAttribute('transform')).toBe('translate(100.0 100.0)')
    }, slow)
  })

  it('open just the graph when the link names an unknown algorithm', async () => {
    const run = { algorithm: 'quantum-sort', options: { start: 'n2' }, step: 2 }
    const hash = await encodeShare({
      document: { kind: 'graph', structure: graph },
      positions,
      run,
    })
    const { store, router } = renderApp(`/graph/build#${hash}`)
    await waitFor(() => expect(router.state.location.hash).toBe(''), { timeout: 5000 })
    expect(selectGraph(store.getState())).toEqual(graph)
    expect(store.getState().player.options).toEqual({})
    expect(store.getState().player.opening).toBeNull()
  })

  it('say why a damaged link could not be opened, and change nothing', async () => {
    const { store, user, router } = renderApp('/graph/build#v2.garbage')
    const before = selectGraph(store.getState())
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('This link is damaged')
    expect(selectGraph(store.getState())).toBe(before)
    expect(router.state.location.hash).toBe('')
    await user.click(within(alert).getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('copy a link to what is on screen', async () => {
    // user-event provides the clipboard
    const { user } = renderApp('/graph/build')
    await user.click(screen.getByRole('button', { name: 'Share' }))
    const item = await screen.findByRole('menuitem', { name: 'Copy link' })
    await waitFor(() => expect(item).not.toHaveAttribute('data-disabled'))
    await user.click(item)
    expect(await screen.findByText('Link copied')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toMatch(/\/build#v2\.[\w-]+$/)
  })

  it('download the graph as JSON and the canvas as SVG', async () => {
    const blobs: Blob[] = []
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob)
      return 'blob:test'
    })
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const { user, store } = renderApp('/graph/build')
    const download = async (name: string) => {
      await user.click(screen.getByRole('button', { name: 'Share' }))
      await user.click(await screen.findByRole('menuitem', { name }))
      await waitFor(() => expect(click).toHaveBeenCalled())
      click.mockClear()
      return blobs.at(-1)!.text()
    }
    const json = fromFile(await download('Download JSON'))
    expect(json?.document.structure).toEqual(selectGraph(store.getState()))
    expect(json?.document.kind).toBe('graph')
    expect(json?.positions.size).toBe(selectGraph(store.getState()).nodes.length)
    const svg = await download('Download SVG image')
    expect(svg).toMatch(/^<\?xml/)
    expect(svg).toContain('<title>Graphed</title>')
    expect(svg).not.toContain('class=')
    click.mockRestore()
  })
})
