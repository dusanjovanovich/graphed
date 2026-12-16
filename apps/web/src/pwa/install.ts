// Installing the app. Where the browser offers it (Chromium), the offer is
// kept until the user asks for it from the palette, and the browser's own
// banner stays away. Safari on iOS offers nothing to a page: there the app
// says once how it is done (install-hint.tsx).

// the browser's offer; its type is not in TypeScript's DOM types
interface InstallOffer extends Event {
  prompt(): Promise<unknown>
}

const isOffer = (event: Event): event is InstallOffer =>
  'prompt' in event && typeof event.prompt === 'function'

let offer: InstallOffer | null = null
const listeners = new Set<() => void>()
const changed = () => listeners.forEach((listener) => listener())

export function watchInstall() {
  window.addEventListener('beforeinstallprompt', (event) => {
    if (!isOffer(event)) return
    event.preventDefault()
    offer = event
    changed()
  })
  window.addEventListener('appinstalled', () => {
    offer = null
    changed()
  })
}

export const subscribeInstall = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const canInstall = () => offer !== null

// Shows the browser's install dialog. An offer is good for one asking.
export async function install() {
  const asked = offer
  offer = null
  changed()
  await asked?.prompt()
}

// What the iOS note needs to know about the device and the visit.
export interface Visit {
  userAgent: string
  // more than one touch point: an iPad says it is a Mac
  touchPoints: number
  // already opened from the Home Screen
  standalone: boolean
  // the note was shown before, on this device
  seen: boolean
  // pages opened in this visit
  pages: number
  automated: boolean
}

// The note shows on an iPhone or an iPad, in the browser, once, and not
// before the visitor has opened a second page: someone who is staying.
export function hintsInstall({
  userAgent,
  touchPoints,
  standalone,
  seen,
  pages,
  automated,
}: Visit) {
  // an iPad asks for desktop pages as a Mac: told apart by its touch screen
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Mac OS X/.test(userAgent) && touchPoints > 1)
  return ios && !standalone && !seen && !automated && pages >= 2
}
