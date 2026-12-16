import { act, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderApp } from '@/test/render-app'

// the link's code loads, but opening the link hits a bug
vi.mock('./load', () => ({
  loadLink: () =>
    Promise.resolve({
      openHash: () => Promise.reject(new Error('a bug while opening')),
    }),
  loadExport: () => Promise.reject(new Error('unused')),
}))

describe('a share link that fails after its code loaded', () => {
  it("isn't reported as being offline: the route's error view shows it", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await act(async () => {
      renderApp('/graph/build#v2.abc')
    })
    expect(screen.queryByText(/couldn't be opened/)).not.toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Start over' })).toBeInTheDocument()
  })
})
