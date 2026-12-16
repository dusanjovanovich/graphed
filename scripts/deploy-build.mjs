// pnpm deploy:build [vX.Y.Z] [--out <dir>]: builds a release tag (the latest
// by default, or main before the first release) the way a deploy ships it,
// and writes the site and a manifest of it to <dir> (deploy-out). Needs no
// credentials and runs anywhere: it is the deploy's dry run, and the first
// job of the Deploy workflow, whose second job uploads exactly these files.
//
// 1. the tag is checked out into a temporary worktree, so nothing
//    uncommitted or untracked can ship
// 2. a clean install from the lockfile, a build without caches, check:dist
//    (which also checks the address written into the pages)
// 3. <dir>/site holds the files, <dir>/build.json the tag, its commit, the
//    site's address, the build's id (its service worker's version) and the
//    SHA-256 of every file, with one digest of them all
//
// No credential reaches the install or the build: the environment they get
// has none of the deploy's variables.
/* oxlint-disable no-console -- a script: its output is the report */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'

import { buildDigest, envValue, latestVersionTag, parseBuildArgs } from './release-lib.mjs'

const root = join(import.meta.dirname, '..')
process.on('uncaughtException', (error) => {
  console.error(`deploy:build: ${error.message}`)
  process.exit(1)
})

const read = (command, args) => execFileSync(command, args, { cwd: root, encoding: 'utf8' }).trim()
const sha256 = (data) => createHash('sha256').update(data).digest('hex')

// every variable but the ones a deploy holds secrets in
const SECRET = /^(?:CLOUDFLARE_|GH_TOKEN$|GITHUB_TOKEN$|ACTIONS_RUNTIME_TOKEN$|ACTIONS_ID_TOKEN)/
const cleanEnv = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !SECRET.test(name)),
)

// { path: sha256 } of every file under `dir`, paths with forward slashes
function manifest(dir) {
  return Object.fromEntries(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
      .map((path) => [relative(dir, path).split('\\').join('/'), sha256(readFileSync(path))])
      .toSorted(([a], [b]) => a.localeCompare(b)),
  )
}

const { tag: asked, out } = parseBuildArgs(process.argv.slice(2))
const tag = asked ?? latestVersionTag(read('git', ['tag', '--list', 'v*']).split('\n'))
const ref = tag ?? 'main'
const commit = read('git', ['rev-parse', '--verify', `${ref}^{commit}`])
const site = envValue(read('git', ['show', `${ref}:apps/web/.env`]), 'VITE_SITE_URL')

const target = resolve(root, out)
const worktree = mkdtempSync(join(tmpdir(), 'graphed-deploy-'))
try {
  execFileSync('git', ['worktree', 'add', '--detach', worktree, ref], {
    cwd: root,
    stdio: 'inherit',
  })
  // the install's prepare script installs git hooks; pointed at a folder
  // inside the worktree, it leaves the repository's own hooks alone
  const env = {
    ...cleanEnv,
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'core.hooksPath',
    GIT_CONFIG_VALUE_0: join(worktree, '.deploy-hooks'),
  }
  const run = (args) => execFileSync('pnpm', args, { cwd: worktree, env, stdio: 'inherit' })
  run(['install', '--frozen-lockfile'])
  run(['exec', 'turbo', 'run', 'build', '--force', '--filter=@graphed/web'])
  run(['check:dist'])

  const dist = join(worktree, 'apps/web/dist')
  const version = /const VERSION = '([^']+)'/.exec(readFileSync(join(dist, 'sw.js'), 'utf8'))?.[1]
  if (!version) throw new Error("the build's service worker has no version: build/pwa-plugin.ts")
  const files = manifest(dist)
  const digest = buildDigest(files, sha256)

  rmSync(target, { recursive: true, force: true })
  mkdirSync(target, { recursive: true })
  cpSync(dist, join(target, 'site'), { recursive: true })
  const build = { tag: tag ?? null, commit, site, version, digest, files }
  writeFileSync(join(target, 'build.json'), `${JSON.stringify(build, null, 2)}\n`)

  console.log(`\n${ref} (${commit.slice(0, 12)}): build ${version}`)
  console.log(`  ${Object.keys(files).length} files, digest ${digest.slice(0, 16)}`)
  console.log(
    `  written to ${relative(root, target) || '.'}${tag ? '' : ' (no release yet, so this was main)'}`,
  )
} finally {
  // cleanup must never hide why the build stopped
  try {
    execFileSync('git', ['worktree', 'remove', '--force', worktree], { cwd: root, stdio: 'ignore' })
  } catch {
    console.warn('deploy:build: could not remove the worktree; run  git worktree prune')
  }
  rmSync(worktree, { recursive: true, force: true })
}
