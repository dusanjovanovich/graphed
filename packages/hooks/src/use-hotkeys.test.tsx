import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Hotkey } from './hotkeys'
import { useHotkeys } from './use-hotkeys'

interface Item {
  id: string
  hotkeys?: Hotkey[]
}

const items: Item[] = [
  { id: 'add', hotkeys: [{ key: 'n' }] },
  { id: 'none' },
  { id: 'del', hotkeys: [{ key: 'Delete' }, { key: 'Backspace' }] },
]

const press = (key: string, target: EventTarget = window) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  target.dispatchEvent(event)
  return event
}

// each test's listener goes with it, so it can't take the next test's keys
afterEach(cleanup)

describe('useHotkeys', () => {
  it('runs the matching item and prevents the default', () => {
    const onMatch = vi.fn()
    renderHook(() => useHotkeys(items, (i) => i.hotkeys, onMatch))
    const event = press('Backspace')
    expect(onMatch).toHaveBeenCalledWith(items[2], event)
    expect(event.defaultPrevented).toBe(true)
    press('x')
    expect(onMatch).toHaveBeenCalledTimes(1)
  })

  it('stops listening on unmount', () => {
    const onMatch = vi.fn()
    const { unmount } = renderHook(() => useHotkeys(items, (i) => i.hotkeys, onMatch))
    unmount()
    press('n')
    expect(onMatch).not.toHaveBeenCalled()
  })

  it('ignores typing in fields unless asked, and prevented events', () => {
    const onMatch = vi.fn()
    const input = document.body.appendChild(document.createElement('input'))
    const { rerender } = renderHook(
      ({ whileTyping }) => useHotkeys(items, (i) => i.hotkeys, onMatch, { whileTyping }),
      { initialProps: { whileTyping: false } },
    )
    press('n', input)
    expect(onMatch).not.toHaveBeenCalled()
    rerender({ whileTyping: true })
    press('n', input)
    expect(onMatch).toHaveBeenCalledTimes(1)

    const prevented = new KeyboardEvent('keydown', { key: 'n', cancelable: true })
    prevented.preventDefault()
    window.dispatchEvent(prevented)
    expect(onMatch).toHaveBeenCalledTimes(1)
    input.remove()
  })

  it('ignores keys inside dialogs unless asked, and events the caller skips', () => {
    const onMatch = vi.fn()
    const dialog = document.body.appendChild(document.createElement('div'))
    dialog.setAttribute('role', 'dialog')
    const button = dialog.appendChild(document.createElement('button'))
    const { rerender } = renderHook(
      ({ inDialogs }) =>
        useHotkeys(items, (i) => i.hotkeys, onMatch, {
          inDialogs,
          skip: (event) => event.key === 'Delete',
        }),
      { initialProps: { inDialogs: false } },
    )
    press('n', button)
    expect(onMatch).not.toHaveBeenCalled()
    rerender({ inDialogs: true })
    press('n', button)
    expect(onMatch).toHaveBeenCalledTimes(1)
    press('Delete')
    expect(onMatch).toHaveBeenCalledTimes(1)
    dialog.remove()
  })

  it('leaves an open menu and a list their typing', () => {
    const onMatch = vi.fn()
    renderHook(() => useHotkeys(items, (i) => i.hotkeys, onMatch))
    for (const role of ['menu', 'listbox']) {
      const overlay = document.body.appendChild(document.createElement('div'))
      overlay.setAttribute('role', role)
      const item = overlay.appendChild(document.createElement('div'))
      press('n', item)
      overlay.remove()
    }
    expect(onMatch).not.toHaveBeenCalled()
    // a menu that is closing has given its typing back
    const closing = document.body.appendChild(document.createElement('div'))
    closing.setAttribute('role', 'menu')
    closing.setAttribute('data-state', 'closed')
    press('n', closing)
    expect(onMatch).toHaveBeenCalledTimes(1)
    closing.remove()
  })

  it('leaves one-character shortcuts alone when asked, and keeps the others', () => {
    const onMatch = vi.fn()
    renderHook(() => useHotkeys(items, (i) => i.hotkeys, onMatch, { characterKeys: false }))
    press('n')
    expect(onMatch).not.toHaveBeenCalled()
    press('Delete')
    expect(onMatch).toHaveBeenCalledTimes(1)
  })

  it('can be disabled', () => {
    const onMatch = vi.fn()
    renderHook(() => useHotkeys(items, (i) => i.hotkeys, onMatch, { enabled: false }))
    press('n')
    expect(onMatch).not.toHaveBeenCalled()
  })
})
