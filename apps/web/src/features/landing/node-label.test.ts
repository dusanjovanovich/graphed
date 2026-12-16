import { describe, expect, it } from 'vitest'

import { marksUpNext } from './node-label'

describe('the up-next mark', () => {
  it('goes before the upcoming stop only', () => {
    expect(marksUpNext('run', true)).toBe(true)
    expect(marksUpNext('run', false)).toBe(false)
  })

  it("isn't put before the stop called Next", () => {
    expect(marksUpNext('next', true)).toBe(false)
  })
})
