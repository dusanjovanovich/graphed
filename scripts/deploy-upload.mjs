// pnpm deploy:upload <dir> --target staging|production --confirm vX.Y.Z:
// uploads the files `pnpm deploy:build` wrote to <dir> to Cloudflare Pages,
// unchanged, then checks the live site. The Deploy workflow's second job
// runs it; it is the only step that gets the Cloudflare token.
//
// 1. the files are the build's: every one matches build.json's SHA-256
// 2. the build is of a release, and --confirm names it
// 3. the Pages project takes direct uploads on main and is served at the
//    address the build wrote into its pages
// 4. production only: staging serves this same build, so what ships was
//    looked at first
// 5. wrangler uploads the files from an empty folder of its own (nothing
//    beside them, such as a functions/ folder, can be picked up), to the
//    staging branch (staging.<project>.pages.dev, a preview with noindex)
//    or to main (production)
// 6. site:check reads the live site, without the credentials, once the
//    new build is the one served
/* oxlint-disable no-console -- a script: its output is the report */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'

import { credentials, getProject, SECRETS, wranglerEnv } from './cloudflare.mjs'
import {
  buildDigest,
  confirmProblem,
  manifestProblems,
  parseUploadArgs,
  projectHosts,
  siteProblems,
  stagingHost,
  TARGETS,
} from './release-lib.mjs'

const root = join(import.meta.dirname, '..')
process.on('uncaughtException', (error) => {
  console.error(`deploy:upload: ${error.message}`)
  process.exit(1)
})
const { pagesProject } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).config
const sha256 = (data) => createHash('sha256').update(data).digest('hex')

function filesOf(dir) {
  return Object.fromEntries(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
      .map((path) => [relative(dir, path).split('\\').join('/'), sha256(readFileSync(path))]),
  )
}

// 1–2: the build, as deploy:build wrote it
const { dir, target, confirm } = parseUploadArgs(process.argv.slice(2))
const out = resolve(root, dir)
const build = JSON.parse(readFileSync(join(out, 'build.json'), 'utf8'))
const site = join(out, 'site')
const changed = manifestProblems(build.files, filesOf(site))
if (changed.length > 0) throw new Error(`the files aren't the build's: ${changed.join('; ')}`)
if (buildDigest(build.files, sha256) !== build.digest)
  throw new Error("build.json's digest doesn't match its files")
const unconfirmed = confirmProblem(build.tag ?? undefined, confirm)
if (unconfirmed) throw new Error(unconfirmed)
const { tag, version } = build
console.log(`${tag} (${build.commit.slice(0, 12)}), build ${version}, to ${target}`)

// 3: the project
const creds = credentials()
const answer = await getProject(creds, pagesProject)
if (answer.status === 404)
  throw new Error(
    `no Pages project "${pagesProject}": run the deploy check with "create the project"`,
  )
if (!answer.ok) throw new Error(`the Pages project can't be read: ${answer.error}`)
const problems = siteProblems(build.site, answer.result)
if (problems.length > 0)
  throw new Error(`${tag} can't go to "${pagesProject}": ${problems.join('; ')}`)
const pagesDev = projectHosts(answer.result)[0]
const staging = `https://${stagingHost(pagesDev)}`

// 4: production ships only what staging serves
async function servedVersion(base) {
  try {
    const worker = await (await fetch(`${base}/sw.js`, { cache: 'no-store' })).text()
    return /const VERSION = '([^']+)'/.exec(worker)?.[1]
  } catch {
    return undefined
  }
}
if (target === 'production') {
  const onStaging = await servedVersion(staging)
  if (onStaging !== version)
    throw new Error(
      `staging serves ${onStaging ? `build ${onStaging}` : 'nothing'}, not ${version}: deploy ${tag} to staging first and look at it`,
    )
  console.log(`  ok    staging serves build ${version}`)
}

// 5: the upload, from a folder holding the files alone
const upload = mkdtempSync(join(tmpdir(), 'graphed-upload-'))
try {
  cpSync(site, join(upload, 'site'), { recursive: true })
  const wrangler = spawnSync(
    join(root, 'node_modules/.bin/wrangler'),
    [
      'pages',
      'deploy',
      'site',
      `--project-name=${pagesProject}`,
      `--branch=${TARGETS[target]}`,
      `--commit-hash=${build.commit}`,
      `--commit-message=${tag}`,
      '--commit-dirty=false',
    ],
    { cwd: upload, env: { ...process.env, ...wranglerEnv(creds) }, stdio: 'inherit' },
  )
  if (wrangler.status !== 0) throw new Error('wrangler did not upload the site')
} finally {
  rmSync(upload, { recursive: true, force: true })
}

// 6: the live site, read without the credentials
const live = target === 'production' ? build.site : staging
const checkEnv = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !Object.values(SECRETS).includes(name)),
)
console.log(`\nChecking ${live}`)
const check = spawnSync(
  'node',
  [
    join(root, 'scripts/site-check.mjs'),
    live,
    `--expect-version=${version}`,
    // the headers this build declares, not today's source: an older
    // release (a rollback) is checked against its own
    `--headers=${join(site, '_headers')}`,
    ...(target === 'production' ? [`--pages-dev=${pagesDev}`] : ['--noindex']),
  ],
  { stdio: 'inherit', env: checkEnv },
)
if (check.status !== 0) {
  console.error(
    target === 'production'
      ? `\n${tag} is live but doesn't pass its checks. Roll back with "Rollback to this deployment" in the Pages dashboard, or deploy the previous release again.`
      : `\n${tag} is on staging but doesn't pass its checks: don't promote it.`,
  )
  process.exitCode = 1
}
