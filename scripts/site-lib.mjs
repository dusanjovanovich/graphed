// Pure helpers for reading a built or served site: its inline scripts and
// the CSP that must allow them, what a host may have injected, a page's
// canonical address, the sitemap, and the headers each kind of file needs.
// Shared by check-dist (the files) and site-check (the live site).
import { createHash } from 'node:crypto'

// a script's hash, as a CSP source lists it
export const scriptHash = (script) =>
  `'sha256-${createHash('sha256').update(script, 'utf8').digest('base64')}'`

// The bodies of a page's inline scripts. A JSON-LD block is data the
// browser never runs, so the CSP doesn't apply to it.
export function inlineScripts(html) {
  return [...html.matchAll(/<script(?![^>]*(?<![\w-])src=)([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter((match) => !match[1].includes('application/ld+json'))
    .map((match) => match[2])
}

// Inline scripts the CSP would block.
export const blockedScripts = (csp, html) =>
  inlineScripts(html).filter((script) => !csp.includes(scriptHash(script)))

// What a host or a proxy in front of it can add to a page: an analytics
// beacon, Rocket Loader, email obfuscation. Each breaks the CSP, and the
// first one tracks visitors.
const INJECTED = [
  ['an analytics beacon', /cloudflareinsights|beacon\.min\.js/],
  ['a script under /cdn-cgi/', /\/cdn-cgi\//],
  ['Rocket Loader', /rocket-loader|data-cfasync/],
]
export const injected = (html) =>
  INJECTED.filter(([, pattern]) => pattern.test(html)).map(([what]) => what)

export const canonicalOf = (html) => /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1]

export const sitemapAddresses = (xml) =>
  [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => loc)

// What a response's headers lack for its kind of file. `secure`: served
// over https by the host, where the build's `_headers` apply in full (a
// local preview sends the page's policy, not the caching rules or HSTS).
export function headerProblems(kind, headers, secure) {
  const has = (name, pattern) => pattern.test(headers.get(name) ?? '')
  const needs = {
    page: [
      ['content-security-policy', /require-trusted-types-for 'script'/],
      ['content-security-policy', /script-src 'self'/],
      ['cross-origin-opener-policy', /^same-origin$/],
      ['cross-origin-embedder-policy', /^require-corp$/],
      ['x-content-type-options', /^nosniff$/],
      ...(secure ? [['strict-transport-security', /max-age=\d{7,}/]] : []),
    ],
    asset: secure ? [['cache-control', /immutable/]] : [],
    worker: secure ? [['cache-control', /no-cache/]] : [],
  }[kind]
  return needs
    .filter(([name, pattern]) => !has(name, pattern))
    .map(([name, pattern]) => `${name} should match ${pattern}, got "${headers.get(name) ?? ''}"`)
}

// A CSP without its script hashes: the hashes depend on the pages, and
// blockedScripts checks them page by page.
const withoutHashes = (csp) =>
  csp
    .replace(/'sha256-[A-Za-z0-9+/=]+'/g, '')
    .replace(/\s+/g, ' ')
    .replace(/ ;/g, ';')
    .trim()

// What a page's headers lack against the full set the build declares
// (`expected`: name and value pairs, from build/headers.ts), compared
// exactly, so a header dropped or weakened on the way is caught. And the
// page says noindex exactly when `noindex` (a preview such as staging):
// production that says it would vanish from search engines.
// The headers a build's `_headers` file gives every page: its `/*` block,
// as [name, value] pairs.
export function pageHeaders(file) {
  const pairs = []
  let inBlock = false
  for (const line of file.split('\n')) {
    if (!/^\s/.test(line)) inBlock = line.trim() === '/*'
    else if (inBlock && line.includes(':')) {
      const at = line.indexOf(':')
      pairs.push([line.slice(0, at).trim(), line.slice(at + 1).trim()])
    }
  }
  return pairs
}

export function headerSetProblems(headers, expected, noindex = false) {
  const problems = []
  for (const [name, value] of expected) {
    const got = headers.get(name) ?? ''
    const csp = name.toLowerCase() === 'content-security-policy'
    if ((csp ? withoutHashes(got) : got) !== (csp ? withoutHashes(value) : value))
      problems.push(`${name} should be "${value}", got "${got}"`)
  }
  const says = /noindex/.test(headers.get('x-robots-tag') ?? '')
  if (says !== noindex)
    problems.push(noindex ? 'should say X-Robots-Tag: noindex' : 'says X-Robots-Tag: noindex')
  return problems
}
