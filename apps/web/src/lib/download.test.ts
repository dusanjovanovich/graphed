import { afterEach, describe, expect, it, vi } from 'vitest'

import { downloadText, fileName } from './download'

describe('downloads', () => {
  afterEach(() => vi.useRealTimers())

  it('name files after the app, the parts and the day', () => {
    vi.useFakeTimers({ now: new Date('2026-11-09T12:00:00Z') })
    expect(fileName()).toBe('graphed-2026-11-09')
    expect(fileName('bfs', 'step', 3)).toBe('graphed-bfs-step-3-2026-11-09')
    // anything else in a part becomes a dash, so a name can't leave its folder
    expect(fileName('../Odd Name/', 'x')).toBe('graphed-odd-name-x-2026-11-09')
  })

  it('click a link to an object URL, then let it go', () => {
    vi.useFakeTimers()
    const click = vi.fn()
    const link = { click, href: '', download: '' }
    vi.stubGlobal('document', { createElement: () => link })
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x')
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    downloadText('a.json', 'application/json', '{}')
    expect(link).toMatchObject({ href: 'blob:x', download: 'a.json' })
    expect(click).toHaveBeenCalledOnce()
    vi.runAllTimers()
    expect(revoke).toHaveBeenCalledWith('blob:x')
    create.mockRestore()
    revoke.mockRestore()
    vi.unstubAllGlobals()
  })
})
