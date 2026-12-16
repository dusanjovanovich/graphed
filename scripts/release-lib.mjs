// Pure helpers for the release, deploy and deploy-check scripts, kept apart
// so `pnpm test:scripts` can test them without git or a network.
import { parseArgs } from 'node:util'

const VERSION_TAG = /^v(\d+)\.(\d+)\.(\d+)$/

// Orders [major, minor, patch] triples.
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

// The highest vX.Y.Z among `tags`, or undefined when there is none.
// Pre-release and other tags are ignored.
export function latestVersionTag(tags) {
  const versions = tags
    .map((tag) => tag.trim())
    .filter((tag) => VERSION_TAG.test(tag))
    .map((tag) => ({ tag, parts: VERSION_TAG.exec(tag).slice(1).map(Number) }))
    .toSorted((a, b) => compare(b.parts, a.parts))
  return versions[0]?.tag
}

// The release before `tag`, to roll back to, or undefined when there is none.
export function previousVersionTag(tags, tag) {
  const parts = VERSION_TAG.exec(tag)?.slice(1).map(Number)
  if (!parts) return undefined
  return latestVersionTag(
    tags.filter((candidate) => {
      const other = VERSION_TAG.exec(candidate.trim())?.slice(1).map(Number)
      return other !== undefined && compare(other, parts) < 0
    }),
  )
}

// `pnpm deploy:build [vX.Y.Z] [--out <dir>]`
export function parseBuildArgs(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    options: { out: { type: 'string', default: 'deploy-out' } },
    allowPositionals: true,
  })
  if (positionals.length > 1) throw new Error('give at most one tag')
  const [tag] = positionals
  if (tag !== undefined && !VERSION_TAG.test(tag)) throw new Error(`${tag} is not a vX.Y.Z tag`)
  return { tag, out: values.out }
}

// Where a deploy goes: staging, a preview the project serves at its own
// address with noindex, or production, the project's main branch.
export const TARGETS = { staging: 'staging', production: 'main' }

// `pnpm deploy:upload <dir> --target staging|production --confirm vX.Y.Z`
export function parseUploadArgs(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    options: { target: { type: 'string' }, confirm: { type: 'string' } },
    allowPositionals: true,
  })
  if (positionals.length !== 1) throw new Error('give the folder deploy:build wrote')
  if (!Object.hasOwn(TARGETS, values.target ?? ''))
    throw new Error(`--target is ${Object.keys(TARGETS).join(' or ')}`)
  return { dir: positionals[0], target: values.target, confirm: values.confirm }
}

// Why a deploy of `tag` may not go ahead, or undefined when it may. The
// version has to be given twice, in the build and as --confirm: the second
// stands for the person who typed it where the deploy was started.
export function confirmProblem(tag, confirm) {
  if (tag === undefined) return 'this build is of main, not a release: only a release deploys'
  if (confirm === undefined) return `to deploy ${tag}, say so: --confirm ${tag}`
  return confirm === tag ? undefined : `--confirm ${confirm} is not ${tag}: nothing deployed`
}

// The address the staging deploy is served at: the project's pages.dev
// host under the branch's name.
export const stagingHost = (pagesDev) => `${TARGETS.staging}.${pagesDev}`

// One digest for a build's files ({ path: sha256 }), the same whatever
// order they were listed in: what staging and production are compared by.
export function buildDigest(files, hash) {
  const lines = Object.keys(files)
    .toSorted()
    .map((path) => `${files[path]}  ${path}\n`)
  return hash(lines.join(''))
}

// The files that differ from the build's manifest: changed, missing or
// added since deploy:build wrote them.
export function manifestProblems(expected, actual) {
  const problems = []
  for (const [path, sum] of Object.entries(expected)) {
    if (!(path in actual)) problems.push(`${path} is missing`)
    else if (actual[path] !== sum) problems.push(`${path} changed`)
  }
  for (const path of Object.keys(actual))
    if (!(path in expected)) problems.push(`${path} was added`)
  return problems
}

// The arguments for commit-and-tag-version. The first release (no vX.Y.Z
// tag yet) is v0.1.0 without a changelog: the commits before it are the
// whole of the app's making, not a release's changes, so the changelog
// starts with the next release. A version asked for by hand wins.
export function releaseArgs(tags, args) {
  const chosen = args.some((arg) => /^--(release-as|first-release)\b/.test(arg))
  if (chosen || latestVersionTag(tags) !== undefined) return args
  return ['--release-as', '0.1.0', '--skip.changelog', ...args]
}

// The value of `name` in the text of an .env file, or '' when it isn't set.
export function envValue(text, name) {
  // spaces and tabs only: an empty value mustn't run on into the next line
  const line = new RegExp(
    String.raw`^[ \t]*(?:export[ \t]+)?${name}[ \t]*[=:][ \t]*(.*)$`,
    'm',
  ).exec(text)
  return (line?.[1] ?? '').trim().replace(/^(['"])(.*)\1$/, '$2')
}

// What's wrong with the site's public address on its own: it is https, a
// bare origin, with no path or trailing slash.
export function addressProblems(site) {
  if (site === '') return ['VITE_SITE_URL is empty']
  let url
  try {
    url = new URL(site)
  } catch {
    return [`VITE_SITE_URL is not an address: ${site}`]
  }
  const problems = []
  if (url.protocol !== 'https:') problems.push(`VITE_SITE_URL must be https: ${site}`)
  if (url.origin !== site)
    problems.push(
      `VITE_SITE_URL must be the origin alone, with no path or trailing slash: write ${url.origin}`,
    )
  return problems
}

// Every address a Pages project is served at: its pages.dev subdomain and
// its custom domains, each once (Cloudflare lists the subdomain among the
// domains too).
export function projectHosts(project) {
  const sub = project.subdomain ?? ''
  const pagesDev = sub === '' ? [] : [sub.endsWith('.pages.dev') ? sub : `${sub}.pages.dev`]
  return [...new Set([...pagesDev, ...(project.domains ?? [])])]
}

// What's wrong with deploying the site at `site` to the Pages `project`
// (as Cloudflare's API describes it): a project deployed from here takes
// direct uploads, its production branch is main, and the address the build
// writes into the pages is one the project is served at.
export function siteProblems(site, project) {
  const problems = addressProblems(site)
  if (project.source)
    problems.push('the project is connected to Git; deploys from here need a Direct Upload project')
  if (project.production_branch !== 'main')
    problems.push(`the project's production branch is ${project.production_branch}, not main`)
  const hosts = projectHosts(project)
  if (problems.length === 0 && !hosts.includes(new URL(site).host))
    problems.push(
      `VITE_SITE_URL (${site}) is not an address of the project; it is served at ${hosts.map((host) => `https://${host}`).join(', ')}`,
    )
  return problems
}
