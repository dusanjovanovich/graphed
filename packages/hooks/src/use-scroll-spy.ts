import { useEffect, useState, type RefObject } from 'react'

import { useRafBatch } from './use-raf-batch'

// Which section a reader is in: the last heading whose top has passed the
// reading line (px from the top of the scroll area), or the first one
// before any has; at the end of the page, the last one (its section may be
// too short to reach the line). -1 when there are no headings.
export function activeSection(tops: readonly number[], line: number, atEnd = false): number {
  if (tops.length === 0) return -1
  if (atEnd) return tops.length - 1
  let active = 0
  tops.forEach((top, i) => {
    if (top <= line) active = i
  })
  return active
}

export interface Section {
  id: string
  text: string
  // the heading's level (2 for an h2), for a list that indents sub-sections
  level: number
}

export interface ScrollSpy {
  // the headings found, in page order
  sections: readonly Section[]
  // the id of the one being read
  active: string | null
}

const sameSections = (a: readonly Section[], b: readonly Section[]) =>
  a.length === b.length &&
  a.every((s, i) => s.id === b[i]!.id && s.text === b[i]!.text && s.level === b[i]!.level)

// The headings (matched by `selector` inside the scroll area `ref`) and
// the one the reader is in, for an "On this page" list. Re-measures on
// scroll and resize, at most once per frame, and whenever `key` changes
// (new content).
export function useScrollSpy(
  ref: RefObject<HTMLElement | null>,
  selector: string,
  { line = 96, key }: { line?: number | undefined; key?: unknown } = {},
): ScrollSpy {
  const [spy, setSpy] = useState<ScrollSpy>({ sections: [], active: null })
  const measure = useRafBatch(() => {
    const root = ref.current
    if (!root) return
    const headings = [...root.querySelectorAll<HTMLElement>(selector)].filter((h) => h.id)
    const top = root.getBoundingClientRect().top
    const index = activeSection(
      headings.map((heading) => heading.getBoundingClientRect().top - top),
      line,
      root.scrollTop > 0 && root.scrollTop + root.clientHeight >= root.scrollHeight - 1,
    )
    const sections = headings.map((h) => ({ id: h.id, text: h.textContent, level: levelOf(h) }))
    const active = headings[index]?.id ?? null
    setSpy((before) =>
      before.active === active && sameSections(before.sections, sections)
        ? before
        : { sections, active },
    )
  })

  useEffect(() => {
    const root = ref.current
    measure()
    root?.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure, { passive: true })
    return () => {
      root?.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
    // `key` is new content to measure, read by measure() from the page
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [ref, measure, key])

  return spy
}

// an h1 to h6 is its number; anything else matched counts as a section (2)
const levelOf = (heading: HTMLElement) => Number(/^H([1-6])$/.exec(heading.tagName)?.[1] ?? 2)
