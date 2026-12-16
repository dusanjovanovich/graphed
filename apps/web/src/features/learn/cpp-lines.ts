import type { CppRuns, CppSection } from './cpp-data.ts'

const isBlank = (runs: CppRuns) => runs.every(([, text]) => text.trim() === '')

const leading = (runs: CppRuns) => {
  const text = runs.map(([, part]) => part).join('')
  return text.length - text.trimStart().length
}

// drops the first `count` characters of a line's runs (its indentation)
function dropStart(runs: CppRuns, count: number): CppRuns {
  let left = count
  return runs.flatMap(([kind, text]) => {
    const cut = Math.min(left, text.length)
    left -= cut
    return cut === text.length ? [] : [[kind, text.slice(cut)] as const]
  })
}

// the first and last line of `from-to` (the whole section without one),
// or null when they aren't both in the section
function rangeIn(section: CppSection, range: string | undefined): [number, number] | null {
  const end = section.startLine + section.lines.length - 1
  const [from = section.startLine, to = end] = range ? range.split('-').map(Number) : []
  return from >= section.startLine && to <= end && from <= to ? [from, to] : null
}

// The lines a note shows of a section: all of it, or `from`-`to` (line
// numbers in the file), without the blank lines at its ends, moved left
// by the indentation they all share (a member function's, inside its
// class), so a phone shows more of each line. Null when the range isn't
// in the section.
export function shownLines(
  section: CppSection,
  range?: string,
): { start: number; lines: CppRuns[] } | null {
  const bounds = rangeIn(section, range)
  if (!bounds) return null
  const [from, to] = bounds
  const lines = section.lines.slice(from - section.startLine, to - section.startLine + 1)
  let first = 0
  while (first < lines.length && isBlank(lines[first] ?? [])) first++
  let last = lines.length - 1
  while (last > first && isBlank(lines[last] ?? [])) last--
  const kept = lines.slice(first, last + 1)
  const shared = Math.min(...kept.filter((runs) => !isBlank(runs)).map(leading))
  return {
    start: from + first,
    lines: kept.map((runs) => (isBlank(runs) ? [] : dropStart(runs, shared))),
  }
}
