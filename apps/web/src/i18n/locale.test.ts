import { describe, expect, it } from 'vitest'

import { pickLocale } from './locale'

describe('pickLocale', () => {
  it('takes the first supported language', () => {
    expect(pickLocale(['fr-FR', 'de-AT', 'en'])).toBe('de')
    expect(pickLocale(['en-GB'])).toBe('en')
    expect(pickLocale(['fr', 'it'])).toBeUndefined()
  })

  it('reads Serbian as Latin unless Cyrillic is asked for', () => {
    expect(pickLocale(['sr'])).toBe('sr-Latn')
    expect(pickLocale(['sr-RS'])).toBe('sr-Latn')
    expect(pickLocale(['sr-Latn-RS'])).toBe('sr-Latn')
    expect(pickLocale(['sr-Cyrl'])).toBe('sr-Cyrl')
  })
})
