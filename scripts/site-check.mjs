// pnpm site:check [address] [--pages-dev=<host>] [--expect-version=<id>] [--noindex] [--headers=<file>]:
// does the site, as served, work as the build made it? Reads only.
//
// - every address in the sitemap answers 200, with no redirect, and its
//   canonical address is itself
// - the pages carry their security headers, and every inline script is
//   allowed by the CSP: nothing was added on the way (an analytics beacon,
//   Rocket Loader, email obfuscation)
// - the service worker, the manifest, robots.txt and an asset answer, with
//   their caching rules
// - every security header is exactly as the build made it: the `_headers`
//   file given with --headers (a deploy passes its own build's), or else as
//   build/headers.ts declares it now; noindex is sent only with --noindex
//   (a preview such as staging)
// - an address that isn't a page answers 404 and still opens the app
// - security.txt answers
// - --pages-dev: the project's pages.dev address, which says noindex when
//   the site has a domain of its own
// - --expect-version: first wait (up to a minute) until the service worker
//   served is that build's, so a check right after a deploy reads the new one
//
// The address defaults to VITE_SITE_URL. Over http (a local preview) the
// rules only the host applies (caching, HSTS) are skipped.
/* oxlint-disable no-console -- a script: its output is the report */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

import { securityPolicy } from '../apps/web/build/headers.ts'
import { envValue } from './release-lib.mjs'
import {
  blockedScripts,
  canonicalOf,
  headerProblems,
  headerSetProblems,
  pageHeaders,
  injected,
  sitemapAddresses,
} from './site-lib.mjs'

const root = join(import.meta.dirname, '..')
const { values, positionals } = parseArgs({
  options: {
    'pages-dev': { type: 'string' },
    'expect-version': { type: 'string' },
    noindex: { type: 'boolean', default: false },
    headers: { type: 'string' },
  },
  allowPositionals: true,
})
const site = envValue(readFileSync(join(root, 'apps/web/.env'), 'utf8'), 'VITE_SITE_URL')
const base = (positionals[0] ?? site).replace(/\/$/, '')
const secure = base.startsWith('https://')
let problems = 0
const ok = (what) => console.log(`  ok    ${what}`)
const fail = (what) => {
  problems++
  console.log(`  FAIL  ${what}`)
}
const get = async (path, init = {}) => {
  try {
    return await fetch(`${base}${path}`, { redirect: 'manual', ...init })
  } catch (cause) {
    return {
      status: 0,
      headers: new Headers(),
      text: () => Promise.resolve(''),
      error: cause.message,
    }
  }
}
const where = (response) =>
  response.status === 0
    ? `no answer (${response.error})`
    : `${response.status}${response.headers.get('location') ? ` to ${response.headers.get('location')}` : ''}`

async function waitForVersion(version) {
  for (let tries = 0; tries < 30; tries++) {
    // oxlint-disable-next-line no-await-in-loop -- polling: each try waits for the last
    const worker = await (await get('/sw.js', { cache: 'no-store' })).text()
    if (worker.includes(`'${version}'`)) return ok(`the build ${version} is the one served`)
    // oxlint-disable-next-line no-await-in-loop -- polling: a pause between tries
    await new Promise((done) => setTimeout(done, 2000))
  }
  fail(`after a minute the site still serves another build than ${version}`)
}

// The sitemap's addresses. Right after a deploy an edge can answer before
// it has the new files, so an empty or failed answer is asked again for
// up to half a minute.
async function sitemap() {
  for (let tries = 1; ; tries++) {
    // oxlint-disable-next-line no-await-in-loop -- polling: each try waits for the last
    const response = await get('/sitemap.xml', { cache: 'no-store' })
    // oxlint-disable-next-line no-await-in-loop -- the body of this try
    const addresses = response.status === 200 ? sitemapAddresses(await response.text()) : []
    if (addresses.length > 0 || tries === 15) return { addresses, response }
    // oxlint-disable-next-line no-await-in-loop -- polling: a pause between tries
    await new Promise((done) => setTimeout(done, 2000))
  }
}

// A page: 200 with no redirect, its own canonical address, its scripts
// allowed, nothing added.
async function page(address, csp) {
  const path = new URL(address).pathname
  const response = await get(path)
  if (response.status !== 200) return fail(`${path}: ${where(response)}`)
  const html = await response.text()
  const found = [
    ...(canonicalOf(html) === address ? [] : [`canonical is ${canonicalOf(html) ?? 'missing'}`]),
    ...blockedScripts(csp, html).map(
      (script) => `an inline script the CSP blocks: ${script.slice(0, 50)}`,
    ),
    ...injected(html).map((what) => `${what} was added to the page`),
  ]
  for (const problem of found) fail(`${path}: ${problem}`)
  return found.length === 0
}

async function pages() {
  const home = await get('/')
  if (home.status !== 200) return fail(`/: ${where(home)}`)
  for (const problem of headerProblems('page', home.headers, secure)) fail(`/: ${problem}`)
  const expected = values.headers
    ? pageHeaders(readFileSync(values.headers, 'utf8'))
    : securityPolicy([], secure ? 'https' : 'http')
  const set = headerSetProblems(home.headers, expected, values.noindex)
  for (const problem of set) fail(`/: ${problem}`)
  if (set.length === 0)
    ok(
      `/: all ${expected.length} security headers as built${values.noindex ? ', and noindex' : ''}`,
    )
  const csp = home.headers.get('content-security-policy') ?? ''
  const { addresses, response } = await sitemap()
  if (addresses.length === 0) return fail(`/sitemap.xml lists no address (${where(response)})`)
  let passed = 0
  // a few at a time, so a small host isn't flooded
  for (let i = 0; i < addresses.length; i += 8) {
    const batch = addresses.slice(i, i + 8).map((address) => page(address, csp))
    // oxlint-disable-next-line no-await-in-loop -- eight at a time, on purpose
    const results = await Promise.all(batch)
    passed += results.filter(Boolean).length
  }
  if (passed === addresses.length)
    ok(
      `all ${passed} pages in the sitemap: 200, their own canonical address, scripts allowed, nothing added`,
    )
  return home
}

// one file: it answers, with the headers its kind needs
async function file(path, kind) {
  if (path === undefined) return fail('/ links no script under /assets/')
  const response = await get(path)
  const found =
    response.status !== 200
      ? [where(response)]
      : kind
        ? headerProblems(kind, response.headers, secure)
        : []
  if (found.length === 0) ok(path)
  for (const problem of found) fail(`${path}: ${problem}`)
}

async function files(home) {
  const html = await home.text()
  const asset = /(?:src|href)="(\/assets\/[^"]+\.js)"/.exec(html)?.[1]
  await Promise.all([
    file('/sw.js', 'worker'),
    file(asset, 'asset'),
    file('/manifest.webmanifest'),
    file('/robots.txt'),
  ])
  // the host answers 404 with the app (404.html); a local preview, 200
  const missing = await get('/no/such/page')
  const status = secure ? [404] : [200, 404]
  if (status.includes(missing.status) && /id="root"/.test(await missing.text()))
    ok(`an address that is no page: ${missing.status}, and the app opens`)
  else fail(`/no/such/page: ${where(missing)}, not ${status.join(' or ')} with the app`)
  await file('/.well-known/security.txt')
}

async function pagesDev(host) {
  const response = await fetch(`https://${host}/`, { redirect: 'manual' }).catch(() => undefined)
  if (!response) return fail(`https://${host}/ doesn't answer`)
  if (/noindex/.test(response.headers.get('x-robots-tag') ?? ''))
    ok(`https://${host} says noindex (the site has a domain of its own)`)
  else
    fail(`https://${host} should say X-Robots-Tag: noindex while the site has a domain of its own`)
}

console.log(`Checking ${base}${secure ? '' : ' (http: the host-only rules are skipped)'}`)
if (values['expect-version']) await waitForVersion(values['expect-version'])
const home = await pages()
if (home) await files(await get('/'))
const ownDomain = secure && !new URL(base).host.endsWith('.pages.dev')
if (values['pages-dev'] && ownDomain) await pagesDev(values['pages-dev'])
console.log(problems === 0 ? '\nThe site works as built.' : `\n${problems} problem(s)`)
process.exitCode = problems === 0 ? 0 : 1
