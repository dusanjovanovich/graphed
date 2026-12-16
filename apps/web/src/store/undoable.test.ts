import { describe, expect, it } from 'vitest'

import { clearHistory, redo, undo, undoable } from './undoable'

describe('undoable', () => {
  const counter = undoable(
    (state: number = 0, action: { type: string }) =>
      action.type === 'inc' ? state + 1 : action.type === 'noop' ? state : state,
    { scope: 'c' },
  )

  it('records, undoes and redoes', () => {
    let s = counter(undefined, { type: 'init' })
    s = counter(s, { type: 'inc' })
    s = counter(s, { type: 'inc' })
    expect(s).toEqual({ past: [0, 1], present: 2, future: [] })
    s = counter(s, undo('c'))
    expect(s).toEqual({ past: [0], present: 1, future: [2] })
    s = counter(s, redo('c'))
    expect(s.present).toBe(2)
    s = counter(s, undo('c'))
    s = counter(s, { type: 'inc' })
    expect(s).toEqual({ past: [0, 1], present: 2, future: [] })
  })

  it('ignores no-ops and empty undo/redo', () => {
    const s = counter(undefined, { type: 'init' })
    expect(counter(s, { type: 'noop' })).toBe(s)
    expect(counter(s, undo('c'))).toBe(s)
    expect(counter(s, redo('c'))).toBe(s)
  })

  it('caps the history and can clear it', () => {
    const capped = undoable((state: number = 0) => state + 1, { scope: 'c', limit: 3 })
    let s = capped(undefined, { type: 'init' })
    for (let i = 0; i < 10; i++) s = capped(s, { type: 'x' })
    expect(s.past).toHaveLength(3)
    s = capped(s, clearHistory('c'))
    expect(s.past).toEqual([])
  })

  it("leaves another scope's undo, redo and clear alone", () => {
    let s = counter(undefined, { type: 'init' })
    s = counter(s, { type: 'inc' })
    expect(counter(s, undo('other'))).toBe(s)
    expect(counter(s, redo('other'))).toBe(s)
    expect(counter(s, clearHistory('other'))).toBe(s)
  })
})
