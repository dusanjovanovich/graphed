import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { UpdateState } from './service-worker'

let state: UpdateState = 'none'
const applyUpdate = vi.fn()
vi.mock('./service-worker', () => ({
  subscribeUpdate: () => () => {},
  updateState: () => state,
  applyUpdate: () => applyUpdate(),
}))

const { UpdateNotice } = await import('./update-notice')

describe('UpdateNotice', () => {
  beforeEach(() => applyUpdate.mockClear())

  it('shows nothing without an update', () => {
    state = 'none'
    const { container } = render(<UpdateNotice />)
    expect(container).toBeEmptyDOMElement()
  })

  it('offers the waiting version, and reloads into it', async () => {
    state = 'ready'
    render(<UpdateNotice />)
    // the text goes into the live region a frame after it appears
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('A new version of Graphed is ready.'),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }))
    expect(applyUpdate).toHaveBeenCalledOnce()
  })

  it('says when another tab already updated', async () => {
    state = 'elsewhere'
    render(<UpdateNotice />)
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('updated in another tab'),
    )
  })

  it('can be put away, and stays away', async () => {
    state = 'ready'
    render(<UpdateNotice />)
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('button', { name: 'Reload' })).toBeNull()
  })
})
