// pnpm release [--dry-run] [-- <commit-and-tag-version options>]: cuts a
// release. The Release workflow runs it on GitHub and pushes the result;
// anywhere else only --dry-run works, so a release can't be cut by accident
// on a machine and part ways with the repository.
//
// On a clean `main` it runs every gate, e2e in every browser (pnpm
// verify:full), and gitleaks over the whole history (required). Then
// commit-and-tag-version reads the Conventional Commits since the last tag,
// bumps the version, writes CHANGELOG.md, commits `chore(release): vX.Y.Z`
// and tags it. Nothing is deployed: the Deploy workflow does that, when you
// choose.
//
// The first release is v0.1.0 without a changelog: the commits before it
// are the making of the app, not a release's changes.
//
// --dry-run skips the gates and prints the version and changelog it would
// write, changing nothing.
/* oxlint-disable no-console -- a script: its output is the report */
import { execFileSync, spawnSync } from 'node:child_process'
import { join } from 'node:path'

import { releaseArgs } from './release-lib.mjs'

const root = join(import.meta.dirname, '..')
// a failure prints one line, not a stack trace
process.on('uncaughtException', (error) => {
  console.error(`release: ${error.message}`)
  process.exit(1)
})
const args = process.argv.slice(2).filter((arg) => arg !== '--')
const dryRun = args.includes('--dry-run')

const run = (command, commandArgs) =>
  execFileSync(command, commandArgs, { cwd: root, stdio: 'inherit' })
const read = (command, commandArgs) =>
  execFileSync(command, commandArgs, { cwd: root, encoding: 'utf8' }).trim()

if (!dryRun && process.env.GITHUB_ACTIONS !== 'true')
  throw new Error(
    'releases are cut on GitHub: Actions › Release › Run workflow (here, --dry-run shows what it would release)',
  )

if (!dryRun) {
  const branch = read('git', ['branch', '--show-current'])
  if (branch !== 'main') throw new Error(`release from main, not ${branch || 'a detached HEAD'}`)
  if (read('git', ['status', '--porcelain']) !== '')
    throw new Error('commit or stash your changes first')

  run('pnpm', ['verify:full'])
  // dev tools run where the deploy credentials are: report their advisories,
  // without failing the release
  run('pnpm', ['run', 'audit:dev'])
  const gitleaks = spawnSync('gitleaks', ['git', '--no-banner', '--redact', '.'], {
    cwd: root,
    stdio: 'inherit',
  })
  if (gitleaks.error) throw new Error('gitleaks is required for a release, and is not installed')
  if (gitleaks.status !== 0) throw new Error('gitleaks found something: see above')
}

const versionArgs = releaseArgs(read('git', ['tag', '--list', 'v*']).split('\n'), args)
if (versionArgs !== args)
  console.log(
    '\nThe first release: v0.1.0, without a changelog (it starts with the next release).\n',
  )
run('pnpm', ['exec', 'commit-and-tag-version', ...versionArgs])
// the tool ends with a hint to push: the Release workflow does the pushing
console.log(
  dryRun
    ? '\nDry run: nothing was changed. (Ignore the push hint above.)'
    : '\nReleased. (Ignore the push hint above: the workflow pushes the commit and the tag.)',
)
