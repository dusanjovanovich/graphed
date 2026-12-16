// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'

// a worker that reports its state changes, as the browser's does
function fakeWorker(state: string) {
  const listeners: (() => void)[] = []
  return {
    state,
    postMessage: vi.fn(),
    addEventListener: (_: string, listener: () => void) => listeners.push(listener),
    become(next: string) {
      this.state = next
      for (const listener of listeners) listener()
    },
  }
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('registerServiceWorker', () => {
  it('notices an update that was already installing when the page registered', async () => {
    vi.stubEnv('PROD', true)
    const installing = fakeWorker('installing')
    const registration = {
      waiting: null,
      installing,
      // the version this page runs, still active while the new one installs
      active: fakeWorker('activated'),
      addEventListener: vi.fn(),
      update: vi.fn(async () => {}),
    }
    vi.stubGlobal('navigator', {
      serviceWorker: {
        // an existing controller: this is an update, not the first install
        controller: {},
        register: vi.fn(async () => registration),
        addEventListener: vi.fn(),
      },
    })
    const { registerServiceWorker, updateState } = await import('./service-worker')
    await registerServiceWorker()
    installing.become('installed')
    expect(updateState()).toBe('ready')
  })

  it('takes a first install for what it is, even once it controls the page', async () => {
    vi.stubEnv('PROD', true)
    const installing = fakeWorker('installing')
    const registration = {
      waiting: null,
      installing,
      active: null as unknown,
      addEventListener: vi.fn(),
      update: vi.fn(async () => {}),
    }
    const serviceWorker = {
      controller: null as unknown,
      register: vi.fn(async () => registration),
      addEventListener: vi.fn(),
    }
    vi.stubGlobal('navigator', { serviceWorker })
    const { registerServiceWorker, updateState } = await import('./service-worker')
    await registerServiceWorker()
    // WebKit: the new worker is active and in control before this page
    // hears it was installed
    registration.active = installing
    serviceWorker.controller = installing
    installing.become('installed')
    expect(updateState()).toBe('none')
  })

  it('listens to a worker once, even when updatefound reports it again', async () => {
    vi.stubEnv('PROD', true)
    const installing = fakeWorker('installing')
    const added = vi.spyOn(installing, 'addEventListener')
    let onUpdateFound = () => {}
    const registration = {
      waiting: null,
      installing,
      active: fakeWorker('activated'),
      addEventListener: (_: string, listener: () => void) => (onUpdateFound = listener),
      update: vi.fn(async () => {}),
    }
    vi.stubGlobal('navigator', {
      serviceWorker: {
        controller: {},
        register: vi.fn(async () => registration),
        addEventListener: vi.fn(),
      },
    })
    const { registerServiceWorker, subscribeUpdate } = await import('./service-worker')
    await registerServiceWorker()
    // the queued updatefound for the same worker still fires afterwards
    onUpdateFound()
    expect(added).toHaveBeenCalledOnce()
    const notified = vi.fn()
    subscribeUpdate(notified)
    installing.become('installed')
    expect(notified).toHaveBeenCalledOnce()
  })

  it('looks for an update when the app comes back to the front', async () => {
    vi.stubEnv('PROD', true)
    const update = vi.fn(async () => {})
    const registration = { waiting: null, installing: null, addEventListener: vi.fn(), update }
    vi.stubGlobal('navigator', {
      serviceWorker: {
        controller: {},
        register: vi.fn(async () => registration),
        addEventListener: vi.fn(),
      },
    })
    const { registerServiceWorker } = await import('./service-worker')
    await registerServiceWorker()
    expect(update).not.toHaveBeenCalled()
    // jsdom's page is visible: the event alone says it came back
    document.dispatchEvent(new Event('visibilitychange'))
    expect(update).toHaveBeenCalledOnce()
  })
})
