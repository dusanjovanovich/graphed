// What each route ships: `pnpm bundle:report` after `pnpm build`. Per
// route it prints the brotli and minified size and the number of files.
// What a route is made of (module by module) is `pnpm analyze` (Sonda).
//   --write     store the result as bundle-baseline.json (committed)
//   --compare   print the change against bundle-baseline.json
// The budgets are .size-limit.js; this is for finding out why they move.
/* oxlint-disable no-console -- a script: its output is the report */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { brotliCompressSync, constants } from 'node:zlib'

import { routes } from './bundle-routes.mjs'

const BASELINE = 'bundle-baseline.json'
const args = new Set(process.argv.slice(2))

const brotli = (buffer) =>
  brotliCompressSync(buffer, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length

function measure(files) {
  let raw = 0
  let compressed = 0
  for (const file of files) {
    const code = readFileSync(file)
    raw += code.length
    compressed += brotli(code)
  }
  return { files: files.length, raw, brotli: compressed }
}

const kB = (bytes) => `${(bytes / 1000).toFixed(1)} kB`
const signed = (bytes) => `${bytes > 0 ? '+' : ''}${kB(bytes)}`

const report = Object.fromEntries(
  Object.entries(routes()).map(([name, files]) => [name, measure(files)]),
)
const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null
const compare = args.has('--compare') && baseline

for (const [name, route] of Object.entries(report)) {
  const before = compare ? baseline[name]?.brotli : undefined
  const change = before === undefined ? '' : `  (${signed(route.brotli - before)})`
  console.log(
    `${name}: ${kB(route.brotli)} brotli, ${kB(route.raw)} minified, ${route.files} files${change}`,
  )
}

if (args.has('--write')) {
  writeFileSync(BASELINE, `${JSON.stringify(report, null, 2)}\n`)
  console.log(`\nwrote ${BASELINE}`)
}
