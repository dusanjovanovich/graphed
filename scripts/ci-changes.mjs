// CI's first job: does the pull request change code, or only docs? Reads the
// files changed between BASE_SHA and HEAD_SHA and writes `code=true|false`
// to the job's outputs. Docs are Markdown and the folders in DOCS_FOLDERS
// (space-separated). Without both commits (a run started by hand), it's code.
/* oxlint-disable no-console -- a script: its output is the report */
import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'

import { docsOnly } from './github-lib.mjs'

const { BASE_SHA: base, HEAD_SHA: head, GITHUB_OUTPUT: output, DOCS_FOLDERS = '' } = process.env
const folders = DOCS_FOLDERS.split(/\s+/).filter(Boolean)

let code = true
if (base && head) {
  const paths = execFileSync('git', ['diff', '--name-only', `${base}...${head}`], {
    encoding: 'utf8',
  }).split('\n')
  code = !docsOnly(paths, folders)
}
console.log(code ? 'code changed: every gate' : 'only docs changed: the docs lane')
if (output) appendFileSync(output, `code=${code}\n`)
