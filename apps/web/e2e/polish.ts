import type { Page } from '@playwright/test'

// What the @polish tests measure: how a page looks and holds still, which a
// flow test doesn't see. They run only at a release (verify:full).

// Records every layout shift from the page's start, with what moved. Call
// before the page loads; read with `shifts`.
export async function watchShifts(page: Page) {
  await page.addInitScript(() => {
    interface Shift extends PerformanceEntry {
      value: number
      hadRecentInput: boolean
      sources?: { node?: Node | null }[]
    }
    const seen: { value: number; moved: string[] }[] = []
    Object.assign(window, { layoutShifts: seen })
    const name = (node: Node | null | undefined) =>
      node instanceof Element
        ? `${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ''}[${node.getAttribute('data-slot') ?? (node.getAttribute('class') ?? '').slice(0, 40)}]`
        : 'text'
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Shift[]) {
        if (entry.hadRecentInput) continue
        seen.push({ value: entry.value, moved: (entry.sources ?? []).map((s) => name(s.node)) })
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })
}

// The shifts so far: their sum (the budget is 0.01) and what moved.
export async function shifts(page: Page) {
  const seen = await page.evaluate(
    () =>
      (window as unknown as { layoutShifts: { value: number; moved: string[] }[] }).layoutShifts,
  )
  return {
    total: seen.reduce((sum, shift) => sum + shift.value, 0),
    moved: [...new Set(seen.flatMap((shift) => shift.moved))],
  }
}

// What reaches past the screen's right edge and makes the page scroll
// sideways: the deepest elements, by tag and slot, or none. A part that
// scrolls inside itself (a command bar, a code listing) doesn't count.
export async function pastTheEdge(page: Page) {
  return page.evaluate(() => {
    const root = document.documentElement
    if (root.scrollWidth <= root.clientWidth) return []
    const clipped = (el: Element) => {
      for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
        const { overflowX } = getComputedStyle(up)
        if (overflowX !== 'visible') return true
      }
      return false
    }
    const past = [...document.body.querySelectorAll('*')].filter(
      (el) => el.getBoundingClientRect().right > root.clientWidth + 1 && !clipped(el),
    )
    return past
      .filter((el) => !past.some((other) => other !== el && el.contains(other)))
      .slice(0, 5)
      .map(
        (el) =>
          `${el.tagName.toLowerCase()}[${el.getAttribute('data-slot') ?? (el.getAttribute('class') ?? '').slice(0, 40)}]`,
      )
  })
}
