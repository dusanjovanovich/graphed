// The app's side of the service worker (build/service-worker.js): register
// it, notice when a new version has installed, and switch to it when the
// user agrees. Production builds only; dev serves files live.

// 'ready': a new version is waiting for this tab's go-ahead.
// 'elsewhere': another tab already switched to it; this tab runs old code
// that the new worker may no longer serve, so it should reload.
export type UpdateState = 'none' | 'ready' | 'elsewhere'

let state: UpdateState = 'none'
let waiting: ServiceWorker | null = null
// set when this tab asked for the new version
let updating = false
const listeners = new Set<() => void>()
const set = (next: UpdateState) => {
  state = next
  for (const listener of listeners) listener()
}

// a worker can be reported twice (installing at registration, then its
// queued updatefound); it is listened to once
const tracked = new WeakSet<ServiceWorker>()

function track(registration: ServiceWorkerRegistration, worker: ServiceWorker | null) {
  if (!worker || tracked.has(worker)) return
  tracked.add(worker)
  const update = () => {
    // An update only while an older worker is still the active one. A
    // controller alone isn't enough: WebKit can let a first install take
    // control before this page hears it was installed.
    const older = registration.active !== null && registration.active !== worker
    if (worker.state === 'installed' && older && navigator.serviceWorker.controller) {
      waiting = worker
      set('ready')
    }
  }
  worker.addEventListener('statechange', update)
  update()
}

// Trusted Types (not in TypeScript's DOM types yet). The CSP only lets
// script URLs through the app's one policy, `graphed`, and it allows only
// the service worker's own URL. A TrustedScriptURL is what register()
// takes; it's typed here as the string it stands for.
interface TrustedTypes {
  createPolicy(
    name: string,
    rules: { createScriptURL: (url: string) => string },
  ): { createScriptURL: (url: string) => string }
}
declare global {
  interface Window {
    trustedTypes?: TrustedTypes | undefined
  }
}

const WORKER_URL = '/sw.js'

function workerUrl(): string {
  const { trustedTypes } = window
  if (!trustedTypes) return WORKER_URL
  const policy = trustedTypes.createPolicy('graphed', {
    createScriptURL(url) {
      if (url !== WORKER_URL) throw new TypeError(`Not a script URL the app loads: ${url}`)
      return url
    },
  })
  return policy.createScriptURL(WORKER_URL)
}

export async function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // a first install takes control too; only a change of an existing
  // controller is an update. Kept current, so a tab that was first
  // controlled by a fresh install still notices a later update elsewhere.
  let controlled = navigator.serviceWorker.controller !== null
  const registration = await navigator.serviceWorker.register(workerUrl())
  track(registration, registration.waiting)
  // one already installing (started by another tab or the browser before
  // this page listened) never fires updatefound here
  track(registration, registration.installing)
  registration.addEventListener('updatefound', () => track(registration, registration.installing))
  // a tab left open for days asks again when it comes back to the front
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    registration.update().catch(() => {
      // offline, or the host is away: the next return asks again
    })
  })
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const wasControlled = controlled
    controlled = true
    if (updating) window.location.reload()
    else if (wasControlled) {
      waiting = null
      set('elsewhere')
    }
  })
}

export const subscribeUpdate = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const updateState = (): UpdateState => state

// Switches to the new version: activates the waiting worker (the page
// reloads when it takes over), or just reloads if another tab already did.
export function applyUpdate() {
  if (state === 'elsewhere' || !waiting) {
    window.location.reload()
    return
  }
  updating = true
  // ServiceWorker.postMessage has no target origin (that is window.postMessage)
  // oxlint-disable-next-line unicorn/require-post-message-target-origin
  waiting.postMessage({ type: 'SKIP_WAITING' })
}
