// Lefthook's pre-push hook: refuses a push to main or of a tag. main moves
// only through a merged pull request, and tags come only from the Release
// workflow. git hands the refs on stdin. For an emergency only:
// LEFTHOOK=0 git push ...
/* oxlint-disable no-console -- a hook: its output is the refusal */
import { readFileSync } from 'node:fs'

import { refusedPushes } from './github-lib.mjs'

const refused = refusedPushes(readFileSync(0, 'utf8'))
for (const reason of refused) console.error(`pre-push: ${reason}`)
process.exitCode = refused.length === 0 ? 0 : 1
