import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { quietLazy } from './quiet-lazy'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const Sheet = ({ open }: Props) => (open ? <p>the sheet</p> : null)
const settle = () => act(async () => {})

describe('quietLazy', () => {
  it('shows the part once its code has loaded', async () => {
    const Quiet = quietLazy<Props>(async () => Sheet)
    render(<Quiet open onOpenChange={vi.fn()} />)
    expect(screen.queryByText('the sheet')).toBeNull()
    await settle()
    expect(screen.getByText('the sheet')).toBeInTheDocument()
  })

  it('shows nothing when the code fails to load, closes, and loads afresh on the next open', async () => {
    const load = vi
      .fn<() => Promise<typeof Sheet>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(Sheet)
    const onOpenChange = vi.fn()
    const Quiet = quietLazy<Props>(load)
    const { rerender } = render(<Quiet open onOpenChange={onOpenChange} />)
    await settle()
    // nothing thrown to an error boundary, and the owner hears it closed
    expect(screen.queryByText('the sheet')).toBeNull()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    // a failure is not retried until it's opened again
    expect(load).toHaveBeenCalledTimes(1)
    rerender(<Quiet open={false} onOpenChange={onOpenChange} />)
    rerender(<Quiet open onOpenChange={onOpenChange} />)
    await settle()
    expect(load).toHaveBeenCalledTimes(2)
    expect(screen.getByText('the sheet')).toBeInTheDocument()
  })

  it('loads nothing while closed', async () => {
    const load = vi.fn(async () => Sheet)
    const Quiet = quietLazy<Props>(load)
    render(<Quiet open={false} onOpenChange={vi.fn()} />)
    await settle()
    expect(load).not.toHaveBeenCalled()
  })
})
