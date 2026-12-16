import { cleanup, fireEvent, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useCommitKeys } from './use-commit-keys'

function Field({ onCommit, onCancel }: { onCommit: () => void; onCancel: () => void }) {
  return <input aria-label="field" onKeyDown={useCommitKeys({ onCommit, onCancel })} />
}

describe('useCommitKeys', () => {
  it('commits on Enter and cancels on Escape', () => {
    const onCommit = vi.fn()
    const onCancel = vi.fn()
    const { getByLabelText } = render(<Field onCommit={onCommit} onCancel={onCancel} />)
    const input = getByLabelText('field')
    fireEvent.keyDown(input, { key: 'Enter' })
    fireEvent.keyDown(input, { key: 'Escape' })
    fireEvent.keyDown(input, { key: 'a' })
    expect(onCommit).toHaveBeenCalledOnce()
    expect(onCancel).toHaveBeenCalledOnce()
  })
})

describe('useCommitKeys while composing', () => {
  it('ignores Enter during IME composition', () => {
    cleanup()
    const onCommit = vi.fn()
    const { getByLabelText } = render(<Field onCommit={onCommit} onCancel={vi.fn()} />)
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
    // jsdom ignores isComposing in the event's options
    Object.defineProperty(event, 'isComposing', { value: true })
    fireEvent(getByLabelText('field'), event)
    expect(onCommit).not.toHaveBeenCalled()
  })
})
