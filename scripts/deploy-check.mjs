// pnpm deploy:check [--create-project]: is everything a deploy needs in
// place? One line per thing to connect, ok or what to do. The Deploy check
// workflow runs it on GitHub, where the Cloudflare secrets are; anywhere
// else it checks what it can and says the rest is checked there. Reads
// only, except --create-project, which creates the Cloudflare Pages project
// when there is none (Direct Upload, production branch main) and prints the
// address Cloudflare gave it.
/* oxlint-disable no-console -- a script: its output is the report */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { addCommand, createProject, getProject, secret, verifyToken } from './cloudflare.mjs'
import {
  addressProblems,
  envValue,
  latestVersionTag,
  projectHosts,
  stagingHost,
  siteProblems,
} from './release-lib.mjs'

const root = join(import.meta.dirname, '..')
const create = process.argv.includes('--create-project')
let todo = 0
const ok = (what) => console.log(`  ok    ${what}`)
const fix = (what, how) => {
  todo++
  console.log(`  todo  ${what}${how ? `\n        ${how}` : ''}`)
}
// wrangler sends usage data unless told not to
const quiet = { ...process.env, WRANGLER_SEND_METRICS: 'false' }
const read = (command, args) => {
  try {
    return execFileSync(command, args, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      env: quiet,
    }).trim()
  } catch {
    return undefined
  }
}

function tools() {
  console.log('Tools')
  const wanted = readFileSync(join(root, '.nvmrc'), 'utf8').trim()
  // the exact version (26.13.0), or a major alone (26)
  const node = wanted.includes('.') ? process.versions.node : process.versions.node.split('.')[0]
  if (node === wanted) ok(`Node ${process.versions.node}`)
  else fix(`Node ${process.versions.node}, the repository pins ${wanted}`, `install Node ${wanted}`)
  const wrangler = read('pnpm', ['exec', 'wrangler', '--version'])
  if (wrangler) ok(`wrangler ${wrangler.split('\n').at(-1)}`)
  else fix('wrangler is missing', 'pnpm install')
}

function settings() {
  console.log('Settings')
  const { pagesProject } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).config
  const env = readFileSync(join(root, 'apps/web/.env'), 'utf8')
  const site = envValue(env, 'VITE_SITE_URL')
  const repo = envValue(env, 'VITE_REPO_URL')
  if (pagesProject) ok(`Pages project name "${pagesProject}" (package.json, config.pagesProject)`)
  else fix('no Pages project name', 'set config.pagesProject in package.json')
  const problems = addressProblems(site)
  if (problems.length === 0) ok(`the site's address ${site} (apps/web/.env, VITE_SITE_URL)`)
  else for (const problem of problems) fix(problem, 'fix it in apps/web/.env')
  if (repo === '')
    console.log(
      '  note  VITE_REPO_URL is empty: the landing page links no repository until it is set',
    )
  else if (repo.startsWith('https://')) ok(`the repository's address ${repo} (VITE_REPO_URL)`)
  else fix(`VITE_REPO_URL is not an https address: ${repo}`, 'fix it in apps/web/.env')
  return { pagesProject, site }
}

function secrets() {
  console.log('Secrets')
  const creds = { token: secret('token'), account: secret('account') }
  if (!creds.token && !creds.account && process.env.GITHUB_ACTIONS !== 'true') {
    console.log(
      '  note  the Cloudflare secrets are on GitHub, not here: run this as Actions › Deploy check to check them',
    )
    return undefined
  }
  if (creds.token) ok('the API token')
  else fix('no API token', addCommand('token'))
  if (creds.account) ok('the account ID')
  else fix('no account ID', addCommand('account'))
  return creds.token && creds.account ? creds : undefined
}

async function token(creds) {
  const answer = await verifyToken(creds)
  if (!answer.ok || answer.result?.status !== 'active')
    return fix(
      `the API token doesn't work: ${answer.error ?? answer.result?.status}`,
      `make a new one (Cloudflare Pages: Edit) and store it again: ${addCommand('token')}`,
    )
  const expires = answer.result.expires_on
  if (!expires)
    return ok('the API token is active, with no expiry (give it one when you next rotate it)')
  const days = Math.floor((Date.parse(expires) - Date.now()) / 86_400_000)
  if (days < 14)
    fix(
      `the API token expires in ${days} days`,
      `rotate it: a new token, then ${addCommand('token')}`,
    )
  else ok(`the API token is active, expires ${expires.slice(0, 10)} (in ${days} days)`)
}

async function project(creds, { pagesProject, site }) {
  let answer = await getProject(creds, pagesProject)
  if (answer.status === 404 && create) {
    answer = await createProject(creds, pagesProject)
    if (answer.ok) ok(`created the Pages project "${pagesProject}"`)
  }
  if (answer.status === 404)
    return fix(
      `no Pages project "${pagesProject}" in this account`,
      'run the deploy check again with "create the project"',
    )
  if (!answer.ok) return fix(`the Pages project can't be read: ${answer.error}`)
  const hosts = projectHosts(answer.result)
  ok(
    `the Pages project "${pagesProject}", served at ${hosts.map((host) => `https://${host}`).join(', ')}`,
  )
  ok(`staging deploys are served at https://${stagingHost(hosts[0])}, with noindex`)
  const problems = siteProblems(site, answer.result)
  for (const problem of problems)
    fix(problem, 'set VITE_SITE_URL in apps/web/.env to one of those addresses and commit it')
  if (problems.length === 0) ok("the site's address is one of the project's")
}

function release() {
  console.log('Release')
  const tag = latestVersionTag((read('git', ['tag', '--list', 'v*']) ?? '').split('\n'))
  if (tag) ok(`the latest release is ${tag}`)
  else fix('no release yet', 'Actions › Release › Run workflow')
}

tools()
const config = settings()
const creds = secrets()
if (creds) {
  console.log('Cloudflare')
  await token(creds)
  if (config.pagesProject) await project(creds, config)
}
release()
console.log(
  todo === 0
    ? '\nReady to deploy: Actions › Deploy › Run workflow'
    : `\n${todo} thing(s) to do before a deploy`,
)
process.exitCode = todo === 0 ? 0 : 1
