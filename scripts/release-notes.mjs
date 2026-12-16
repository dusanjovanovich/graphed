// node scripts/release-notes.mjs vX.Y.Z: prints the notes of that release's
// GitHub release, its section of CHANGELOG.md. The Release workflow runs it.
/* oxlint-disable no-console -- a script: its output is the notes */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { releaseNotes } from './github-lib.mjs'

const tag = process.argv[2]
if (!tag || !/^v\d+\.\d+\.\d+$/.test(tag)) {
  console.error('usage: node scripts/release-notes.mjs vX.Y.Z')
  process.exit(1)
}
const file = join(import.meta.dirname, '..', 'CHANGELOG.md')
process.stdout.write(releaseNotes(existsSync(file) ? readFileSync(file, 'utf8') : '', tag))
