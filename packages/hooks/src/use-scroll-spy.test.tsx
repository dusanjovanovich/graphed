import { act, render, screen, waitFor } from '@testing-library/react'
import { useRef } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { activeSection, useScrollSpy } from './use-scroll-spy'

describe('activeSection', () => {
  it('is the last heading above the reading line, or the first', () => {
    expect(activeSection([], 100)).toBe(-1)
    expect(activeSection([200, 600], 100)).toBe(0)
    expect(activeSection([-300, 50, 600], 100)).toBe(1)
    expect(activeSection([-900, -500, -100], 100)).toBe(2)
  })

  it('is the last heading once the page is scrolled to its end', () => {
    // short last sections never reach the line: at the end, the last one is read
    expect(activeSection([-300, 300, 500], 100, true)).toBe(2)
    expect(activeSection([], 100, true)).toBe(-1)
  })
})

function Spy({ tops }: { tops: number[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const { active, sections } = useScrollSpy(ref, 'h2', { line: 100 })
  return (
    <div ref={ref} data-testid="root">
      {tops.map((top, i) => (
        <h2 key={top} id={`s${i}`} data-top={top}>
          Section {i}
        </h2>
      ))}
      <output>{active ?? 'none'}</output>
      <p data-testid="sections">{sections.map((s) => s.text).join('|')}</p>
    </div>
  )
}

describe('useScrollSpy', () => {
  it('follows the headings as the area scrolls', () => {
    vi.useFakeTimers()
    let offset = 0
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const top = this.dataset['top'] ? Number(this.dataset['top']) - offset : 0
      return { top } as DOMRect
    })
    render(<Spy tops={[0, 400, 800]} />)
    act(() => {
      vi.advanceTimersByTime(20)
    })
    expect(screen.getByRole('status').textContent).toBe('s0')
    expect(screen.getByTestId('sections').textContent).toBe('Section 0|Section 1|Section 2')
    offset = 500
    act(() => {
      screen.getByTestId('root').dispatchEvent(new Event('scroll'))
      vi.advanceTimersByTime(20)
    })
    expect(screen.getByRole('status').textContent).toBe('s1')
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('gives each heading its level', () => {
    function Levels() {
      const ref = useRef<HTMLDivElement>(null)
      const { sections } = useScrollSpy(ref, 'h2, h3')
      return (
        <div ref={ref}>
          <h2 id="a">A</h2>
          <h3 id="b">B</h3>
          <p data-testid="levels">{sections.map((s) => `${s.id}${s.level}`).join(' ')}</p>
        </div>
      )
    }
    render(<Levels />)
    return waitFor(() => expect(screen.getByTestId('levels').textContent).toBe('a2 b3'))
  })
})
