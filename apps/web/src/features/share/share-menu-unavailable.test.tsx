import { act, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderApp } from '@/test/render-app'
import { selectGraph } from '@/store/document'
import { selectionSet, selectSelection } from '@/store/editor'

// the link can't be built (the view's document never loaded), and the
// picture's code doesn't load
vi.mock('./load', () => ({
  loadLink: () =>
    Promise.resolve({
      hashFor: () => Promise.reject(new Error("The tree's document hasn't loaded")),
    }),
  loadExport: () => Promise.reject(new Error('offline')),
}))

describe('the share menu when no link can be built', () => {
  it('stays usable, with the link items disabled and nothing left unhandled', async () => {
    const { user } = renderApp('/graph/build')
    await user.click(screen.getByRole('button', { name: 'Share' }))
    const copy = await screen.findByRole('menuitem', { name: 'Copy link' })
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(copy).toHaveAttribute('data-disabled')
    expect(screen.getByRole('menuitem', { name: 'Download JSON' })).toBeInTheDocument()
  })
  it('says a download failed, and gives the selection back', async () => {
    const { user, store } = renderApp('/graph/build')
    const node = selectGraph(store.getState()).nodes[0]!.id
    act(() => {
      store.dispatch(selectionSet([node]))
    })
    await user.click(screen.getByRole('button', { name: 'Share' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Download SVG image' }))
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't download the file")
    expect(selectSelection(store.getState())).toEqual([node])
  })
})
