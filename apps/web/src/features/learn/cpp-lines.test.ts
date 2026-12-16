import { describe, expect, it } from 'vitest'

import type { CppSection } from './cpp-data'
import { shownLines } from './cpp-lines'
import { starterText } from './cpp-sources'

// a section of plain lines (one run each) starting at line 10
const section = (lines: string[]): CppSection => ({
  name: 'search',
  startLine: 10,
  indent: '\t',
  inClass: 'tree',
  lines: lines.map((line) => (line === '' ? [] : [[0, line] as const])),
})
const texts = (shown: ReturnType<typeof shownLines>) =>
  shown?.lines.map((runs) => runs.map(([, text]) => text).join(''))

describe('the lines a note shows of a section', () => {
  const code = section(['\t// finds it', '\tbool find() {', '\t\treturn true;', '\t}', '', ''])

  it('shows all of it, without the blank lines at the end, moved left', () => {
    const shown = shownLines(code)
    expect(shown?.start).toBe(10)
    expect(texts(shown)).toEqual(['// finds it', 'bool find() {', '\treturn true;', '}'])
  })

  it('shows some of its lines, numbered as in the file', () => {
    const shown = shownLines(code, '11-13')
    expect(shown?.start).toBe(11)
    expect(texts(shown)).toEqual(['bool find() {', '\treturn true;', '}'])
  })

  it('leaves out blank lines at the start of a range', () => {
    const spaced = section(['', '\tint x;', '', '\tint y;'])
    const shown = shownLines(spaced, '10-13')
    expect(shown?.start).toBe(11)
    expect(texts(shown)).toEqual(['int x;', '', 'int y;'])
  })

  it('moves left by what the lines share, across runs', () => {
    const split: CppSection = {
      ...code,
      lines: [
        [
          [0, '\t'],
          [1, '\tint'],
          [0, ' x;'],
        ],
        [[1, '\tint y;']],
      ],
    }
    expect(texts(shownLines(split))).toEqual(['\tint x;', 'int y;'])
    // the kinds stay with their text
    expect(shownLines(split)?.lines[0]).toEqual([
      [1, '\tint'],
      [0, ' x;'],
    ])
  })

  it('has nothing for a range outside the section', () => {
    expect(shownLines(code, '9-12')).toBeNull()
    expect(shownLines(code, '12-16')).toBeNull()
    expect(shownLines(code, '13-12')).toBeNull()
  })
})

describe('the starter as one text', () => {
  it('is the header itself when there is one', () => {
    expect(starterText([{ name: 'trie.h', text: 'class trie {};\n' }])).toBe('class trie {};\n')
  })

  it('names where each header goes in the collection, above it, when there are several', () => {
    expect(
      starterText([
        { name: 'trees/a.h', text: 'int a;\n' },
        { name: 'trees/b.h', text: 'int b;\n' },
      ]),
    ).toBe('// ---- starters/trees/a.h ----\nint a;\n\n// ---- starters/trees/b.h ----\nint b;\n')
  })
})
