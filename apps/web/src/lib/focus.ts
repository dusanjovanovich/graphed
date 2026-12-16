// The one place that moves focus by hand, so every move follows the same
// rules: the page scrolls only for a field the user called for, and a
// heading focused to say where the reader is draws no ring.

type Focusable = HTMLElement | SVGElement

const canFocus = (element: Element | null | undefined): element is Focusable =>
  (element instanceof HTMLElement || element instanceof SVGElement) && element.isConnected

// jsdom has no layout: what it can't measure counts as shown
const shown = (element: Element) =>
  'checkVisibility' in element ? element.checkVisibility() : true

// Focuses an element; false when there is none. The page doesn't scroll to
// it unless asked (`reveal`, for a field the user called for).
export function focusOn(
  element: Element | null | undefined,
  { reveal = false }: { reveal?: boolean } = {},
): boolean {
  if (!canFocus(element)) return false
  element.focus({ preventScroll: !reveal })
  return true
}

// the heading of the page on screen (a view that is kept but hidden has one too)
const pageHeading = () =>
  [...(document.getElementById('main')?.querySelectorAll('h1') ?? [])].find(shown)

// Focuses the page's heading, so a screen reader says where it is and Tab
// starts there; the main region when a page has no heading.
export function focusHeading(): boolean {
  const heading = pageHeading()
  if (!heading) return focusOn(document.getElementById('main'))
  heading.setAttribute('tabindex', '-1')
  heading.classList.add('outline-none')
  return focusOn(heading)
}

// Whether focus is nowhere a keyboard user can go on from: on the page
// itself, in something hidden, or inside a dialog or menu that is closing.
export function focusLost(): boolean {
  const active = document.activeElement
  if (!active || active === document.body) return true
  return !shown(active) || active.closest('[data-state="closed"]') !== null
}

// what this needs of the router: where it is, and to hear of each change
interface Navigations {
  state: { location: { pathname: string } }
  subscribe(
    listener: (state: { location: { pathname: string }; navigation: { state: string } }) => void,
  ): () => void
}

// Arriving on another page with focus lost (the link or the dialog that led
// there went with the old page) puts it on the new page's heading. A link
// that stays, like a view's tab, keeps focus; so do the visit's first page
// and a language switch, which are not arrivals.
export function focusOnArrival(router: Navigations): () => void {
  let path = router.state.location.pathname
  return router.subscribe(({ location, navigation }) => {
    if (navigation.state !== 'idle' || location.pathname === path) return
    path = location.pathname
    // The router says so before the new page is on screen, and the old
    // page's link may still hold focus then: for a third of a second, watch
    // for focus to be lost and for a heading that isn't the old page's (two
    // pages can share one heading element, so the wait has an end).
    const old = pageHeading()
    const land = (frames: number) =>
      requestAnimationFrame(() => {
        const heading = pageHeading()
        const arrived = (heading !== undefined && heading !== old) || frames === 0
        if (focusLost() && arrived) focusHeading()
        else if (frames > 0) land(frames - 1)
      })
    land(20)
  })
}
