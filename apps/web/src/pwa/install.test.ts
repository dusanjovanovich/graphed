// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'

import { hintsInstall, type Visit } from './install'

afterEach(() => vi.resetModules())

describe('installing where the browser offers it', () => {
  it('keeps the offer, asks once, and forgets it', async () => {
    const { canInstall, install, subscribeInstall, watchInstall } = await import('./install')
    const heard = vi.fn()
    subscribeInstall(heard)
    watchInstall()
    expect(canInstall()).toBe(false)
    const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: vi.fn(async () => {}),
    })
    window.dispatchEvent(offer)
    // the browser's own banner stays away
    expect(offer.defaultPrevented).toBe(true)
    expect(canInstall()).toBe(true)
    await install()
    expect(offer.prompt).toHaveBeenCalledOnce()
    expect(canInstall()).toBe(false)
    expect(heard).toHaveBeenCalledTimes(2)
  })
})

describe('the note on iOS', () => {
  const iphone: Visit = {
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1',
    touchPoints: 5,
    standalone: false,
    seen: false,
    pages: 2,
    automated: false,
  }

  it('shows on an iPhone or an iPad in the browser, from the second page', () => {
    expect(hintsInstall(iphone)).toBe(true)
    expect(hintsInstall({ ...iphone, userAgent: 'Mozilla/5.0 (Intel Mac OS X 10_15_7)' })).toBe(
      true,
    )
    expect(hintsInstall({ ...iphone, pages: 1 })).toBe(false)
  })

  it('stays away once seen, once installed, on other devices and from software', () => {
    expect(hintsInstall({ ...iphone, seen: true })).toBe(false)
    expect(hintsInstall({ ...iphone, standalone: true })).toBe(false)
    expect(hintsInstall({ ...iphone, automated: true })).toBe(false)
    expect(
      hintsInstall({
        ...iphone,
        userAgent: 'Mozilla/5.0 (Intel Mac OS X 10_15_7)',
        touchPoints: 0,
      }),
    ).toBe(false)
    expect(hintsInstall({ ...iphone, userAgent: 'Mozilla/5.0 (Linux; Android 14)' })).toBe(false)
  })
})
