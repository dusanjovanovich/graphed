// pnpm check:dist: what the build is about to publish holds only what it
// should, and works under its own headers. Run after `pnpm build` (part of
// `pnpm verify` and every deploy). It flags, in apps/web/dist:
//   - an inline script the CSP in _headers doesn't allow by hash (production
//     would block it: the page would flash or break), a CSP without the
//     worker and manifest, a cached sw.js, a worker without its precache
//   - source maps, and references to them
//   - absolute paths from the machine that built it (/Users/…, /home/…)
//   - strings shaped like secrets (cloud and GitHub tokens, private keys)
//   - metadata in images (PNG text chunks, EXIF, XMP: device, author, paths)
//   - kinds of files a static site doesn't serve (sources, logs, env files)
// and, in apps/web/.env*, any variable but the public ones the app reads.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { envValue } from './release-lib.mjs'
import { blockedScripts, canonicalOf, inlineScripts } from './site-lib.mjs'

// what the site serves; `_headers` is Cloudflare's header file
const SERVED = new Set([
  '.html',
  '.js',
  '.css',
  '.svg',
  '.png',
  '.webp',
  '.ico',
  '.woff2',
  '.txt',
  '.xml',
  '.webmanifest',
])
const TEXT = new Set(['.html', '.js', '.css', '.svg', '.txt', '.xml', '.webmanifest', ''])

// the only variables .env files may set: public values the app inlines
export const PUBLIC_ENV = new Set(['VITE_SITE_URL', 'VITE_REPO_URL'])

const LEAKS = [
  ['source map reference', /sourceMappingURL=/],
  [
    'absolute local path',
    /(?:\/Users\/[A-Za-z0-9._-]+\/|\/home\/[A-Za-z0-9._-]+\/|[A-Z]:\\\\Users\\\\)/,
  ],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ['API secret key', /\bsk-[A-Za-z0-9_-]{20,}\b/],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['Cloudflare variable', /\bCLOUDFLARE_(?:API_TOKEN|ACCOUNT_ID)\b/],
]

// The chunk types in a PNG or WebP file, read from its structure (not
// searched for in the bytes: compressed image data can contain any text).
function chunks(bytes) {
  const types = []
  if (bytes.subarray(1, 4).toString('latin1') === 'PNG') {
    // signature, then length (4), type (4), data, CRC (4)
    for (let at = 8; at + 8 <= bytes.length;) {
      const length = bytes.readUInt32BE(at)
      types.push(bytes.subarray(at + 4, at + 8).toString('latin1'))
      at += 12 + length
    }
  } else if (bytes.subarray(8, 12).toString('latin1') === 'WEBP') {
    // RIFF header, then FourCC (4), little-endian size (4), data, padded to even
    for (let at = 12; at + 8 <= bytes.length;) {
      const size = bytes.readUInt32LE(at + 4)
      types.push(bytes.subarray(at, at + 4).toString('latin1'))
      at += 8 + size + (size % 2)
    }
  }
  return types
}

// metadata chunks: PNG text and EXIF, WebP EXIF and XMP
const METADATA_CHUNKS = new Set(['tEXt', 'iTXt', 'zTXt', 'eXIf', 'EXIF', 'XMP '])

// Violations in one file: { rule } list. `name` is its path in dist.
// the host's own files (Cloudflare Pages), which have no extension
const HOST_FILES = new Set(['_headers', '_redirects'])

// What would make Cloudflare Pages run code on its servers instead of
// serving files: the site is static, and stays so
function serverCode(parts) {
  if (parts.includes('_worker.js')) return 'a Pages Worker (_worker.js) would run on the server'
  if (parts[0] === 'functions') return 'a Pages Functions folder would run on the server'
  if (parts.at(-1) === '_routes.json') return 'a Pages Functions routing file (_routes.json)'
  return null
}

// Whether a file is a kind the site serves: its kind's problem, or null
function kindProblem(name) {
  const parts = name.split(/[\\/]/)
  const base = parts.at(-1) ?? ''
  const server = serverCode(parts)
  if (server) return server
  // .env, .npmrc, .git-credentials, .DS_Store…: never part of a site
  // (extname() calls them extensionless, so they'd pass as text otherwise)
  if (parts.some((part, i) => part.startsWith('.') && !(i === 0 && part === '.well-known')))
    return 'hidden file'
  if (HOST_FILES.has(base)) return null
  const ext = extname(base)
  if (ext === '') return 'file without a kind'
  if (ext === '.map') return 'source map file'
  return SERVED.has(ext) ? null : `unexpected file kind (${ext})`
}

// What a served file holds that it shouldn't
function contentProblems(name, bytes) {
  const ext = HOST_FILES.has(name.split(/[\\/]/).at(-1) ?? '') ? '' : extname(name)
  if (TEXT.has(ext)) {
    const text = bytes.toString('utf8')
    return LEAKS.filter(([, pattern]) => pattern.test(text)).map(([rule]) => rule)
  }
  if (ext === '.png' || ext === '.webp')
    return chunks(bytes)
      .filter((type) => METADATA_CHUNKS.has(type))
      .map((type) => `image metadata (${type.trim()})`)
  return []
}

export function inspectFile(name, bytes) {
  const problem = kindProblem(name)
  return problem ? [problem] : contentProblems(name, bytes)
}

// Violations in an .env file: variables that aren't public
export function inspectEnv(text) {
  return (
    text
      .split('\n')
      // NAME=value, export NAME=value and NAME: value (dotenv reads all three)
      .map((line) => /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*[=:]/.exec(line)?.[1])
      .filter((name) => name !== undefined && !PUBLIC_ENV.has(name))
      .map(
        (name) => `variable ${name} is not one of the public ones (${[...PUBLIC_ENV].join(', ')})`,
      )
  )
}

function* files(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) yield* files(path)
    else yield path
  }
}

// Problems with the headers, the inline scripts and the service worker:
// `pages` maps each built page's name to its HTML.
export function inspectCsp(headers, pages, worker) {
  const inline = [...pages.values()].flatMap(inlineScripts)
  const problems = [...pages.values()]
    .flatMap((html) => blockedScripts(headers, html))
    .map((script) => `inline script not allowed by the CSP: ${script.slice(0, 40)}…`)
  if (inline.length === 0)
    problems.push('no inline scripts: is the theme pre-paint script missing?')
  for (const directive of ["worker-src 'self'", "manifest-src 'self'"])
    if (!headers.includes(directive)) problems.push(`the CSP lacks ${directive}`)
  if (!/\/sw\.js\n\s+Cache-Control: no-cache/.test(headers))
    problems.push('/sw.js must be served with Cache-Control: no-cache')
  if (!worker.includes('PRECACHE = ["/",') || worker.includes('__PRECACHE__'))
    problems.push('sw.js has no precache list (build/pwa-plugin.ts)')
  return problems
}

// Problems with where the pages are: every address in the sitemap has its
// own page, written as `<route>.html` (the root as `index.html`). A folder's
// `index.html` is served only at the address with a trailing slash, and the
// address without one, the one the app links to, is redirected.
export function inspectPages(pageNames, sitemap) {
  const names = new Set(pageNames)
  const problems = [...names]
    .filter((name) => name !== 'index.html' && name.endsWith('index.html'))
    .map(
      (name) =>
        `${name}: a page in a folder is served only with a trailing slash; write it as <route>.html`,
    )
  const addresses = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, loc]) => new URL(loc).pathname,
  )
  if (addresses.length === 0) problems.push('the sitemap lists no address')
  for (const path of addresses) {
    const page = path === '/' ? 'index.html' : `${path.slice(1)}.html`
    if (!names.has(page)) problems.push(`${path} is in the sitemap but has no page (${page})`)
  }
  return problems
}

// Problems with the address the build wrote into the site: robots.txt's
// sitemap and every page's canonical link must be on `site`, the address in
// apps/web/.env. An override (a .env.production, a variable in the shell or
// on the runner) would otherwise ship pages that point somewhere else.
export function inspectAddress(site, robots, pages) {
  if (!site) return ['apps/web/.env sets no VITE_SITE_URL']
  const problems = []
  if (!robots.includes(`Sitemap: ${site}/sitemap.xml`))
    problems.push(`robots.txt doesn't point at ${site}/sitemap.xml`)
  for (const [name, html] of pages) {
    const canonical = canonicalOf(html)
    if (canonical !== undefined && !canonical.startsWith(`${site}/`))
      problems.push(`${name}: its canonical address ${canonical} isn't on ${site}`)
  }
  return problems
}

function main() {
  const root = join(fileURLToPath(import.meta.url), '../..')
  const dist = join(root, 'apps/web/dist')
  const problems = []
  let count = 0
  for (const path of files(dist)) {
    count++
    for (const rule of inspectFile(relative(dist, path), readFileSync(path)))
      problems.push(`${relative(root, path)}: ${rule}`)
  }
  const read = (name) =>
    existsSync(join(dist, name)) ? readFileSync(join(dist, name), 'utf8') : ''
  const pages = new Map(
    [...files(dist)]
      .map((path) => relative(dist, path))
      .filter((name) => name.endsWith('.html') && !name.startsWith('sonda'))
      .map((name) => [name, read(name)]),
  )
  for (const problem of inspectCsp(read('_headers'), pages, read('sw.js')))
    problems.push(`csp: ${problem}`)
  for (const problem of inspectPages(pages.keys(), read('sitemap.xml')))
    problems.push(`pages: ${problem}`)
  const site = envValue(readFileSync(join(root, 'apps/web/.env'), 'utf8'), 'VITE_SITE_URL')
  for (const problem of inspectAddress(site, read('robots.txt'), pages))
    problems.push(`address: ${problem}`)
  const app = join(root, 'apps/web')
  for (const name of readdirSync(app).filter((file) => file.startsWith('.env'))) {
    for (const rule of inspectEnv(readFileSync(join(app, name), 'utf8')))
      problems.push(`apps/web/${name}: ${rule}`)
  }
  if (problems.length > 0) {
    for (const problem of problems) console.error(problem)
    console.error(`\n${problems.length} problem(s) in what would be published (docs: SECURITY.md).`)
    process.exit(1)
  }
  console.log(`dist: ${count} files, nothing that shouldn't ship; CSP and worker in order`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
