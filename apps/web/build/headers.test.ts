import { createHash } from 'node:crypto'

import { describe, expect, it } from 'vitest'

import { prePaintScript } from '@graphed/tokens'

import { cspHash, securityHeaders, securityPolicy } from './headers'

describe('security headers', () => {
  it('allows exactly the pre-paint script by its hash', () => {
    const hash = createHash('sha256').update(prePaintScript).digest('base64')
    expect(cspHash(prePaintScript)).toBe(`'sha256-${hash}'`)
    expect(securityHeaders([prePaintScript])).toContain(`script-src 'self' 'sha256-${hash}'`)
  })

  it('blocks framing, plugins and third parties', () => {
    const headers = securityHeaders([])
    expect(headers).toContain("frame-ancestors 'none'")
    expect(headers).toContain("object-src 'none'")
    expect(headers).toContain("default-src 'self'")
    expect(headers).toContain('X-Content-Type-Options: nosniff')
    expect(headers).toContain("require-trusted-types-for 'script'; trusted-types graphed")
  })

  it('keeps the pages.dev copy out of search results when the site has its own domain', () => {
    expect(securityHeaders([], 'https://graphed.example.org')).toContain(
      'https://:project.pages.dev/*\n  X-Robots-Tag: noindex',
    )
    expect(securityHeaders([], 'https://graphed.pages.dev')).not.toContain(
      'https://:project.pages.dev/*',
    )
  })

  it('keeps every preview (staging, each deployment address) out of search results', () => {
    expect(securityHeaders([], 'https://graphed.pages.dev')).toContain(
      'https://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex',
    )
  })

  it('isolates the page and insists on HTTPS', () => {
    const headers = securityHeaders([])
    expect(headers).toContain('Cross-Origin-Embedder-Policy: require-corp')
    expect(headers).toContain('Strict-Transport-Security: max-age=63072000; includeSubDomains\n')
    expect(headers).not.toContain('preload')
    expect(headers).toContain('upgrade-insecure-requests')
  })

  it('leaves requests as they are on the local preview, served over plain HTTP', () => {
    const csp = new Map(securityPolicy([], 'http')).get('Content-Security-Policy')
    expect(csp).not.toContain('upgrade-insecure-requests')
    expect(csp).toContain("default-src 'self'")
  })
})
