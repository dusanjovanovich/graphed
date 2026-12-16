import { describe, expect, it } from 'vitest'

import { parseIntWithin } from './parse-int'

const small = (n: number) => Math.abs(n) <= 999

describe('parseIntWithin', () => {
  it('reads a whole number, with spaces and a sign', () => {
    expect(parseIntWithin(' -42 ', small)).toBe(-42)
    expect(parseIntWithin('7', small)).toBe(7)
  })

  it('rejects what is not a whole number or does not fit', () => {
    expect(parseIntWithin('', small)).toBeUndefined()
    expect(parseIntWithin('1.5', small)).toBeUndefined()
    expect(parseIntWithin('12a', small)).toBeUndefined()
    expect(parseIntWithin('1000', small)).toBeUndefined()
  })
})
