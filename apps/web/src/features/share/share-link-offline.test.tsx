import { act, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderApp } from '@/test/render-app'

// the link's code can't be fetched (offline before it was cached)
vi.mock('./load', () => ({
  loadLink: () => Promise.reject(new Error('offline')),
  loadExport: () => Promise.reject(new Error('offline')),
}))

describe('a share link whose code fails to load', () => {
  it('says so, and keeps the link so a reload can open it', async () => {
    let app: ReturnType<typeof renderApp> | undefined
    await act(async () => {
      app = renderApp('/graph/build#v2.abc')
    })
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't be opened/)
    expect(app?.router.state.location.hash).toBe('#v2.abc')
  })
})
