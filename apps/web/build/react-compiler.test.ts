// The React Compiler skips a function it can't compile without saying so:
// the build still works, the component just isn't memoized. This runs the
// compiler the build uses over every component and hook source and fails on
// any skipped function, so a bailout is fixed when it's written.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { transformAsync } from '@babel/core'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../..')
const sources = ['apps/web/src', 'packages/ui/src', 'packages/viz/src', 'packages/hooks/src']
const skip = /\.(test|stories)\.tsx?$|\.d\.ts$/

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === 'paraglide' ? [] : files(path)
    return /\.tsx?$/.test(entry.name) && !skip.test(entry.name) ? [path] : []
  })
}

interface CompilerEvent {
  kind: string
  fnName?: string | null
  fnLoc?: { start: { index: number }; end: { index: number } } | null
  detail?: { reason?: string; options?: { reason?: string } }
}

// a function that opts out with 'use no memo' (and says why) is still
// analysed and reported; it isn't a bailout
const optedOut = (source: string, { fnLoc }: CompilerEvent) =>
  fnLoc ? source.slice(fnLoc.start.index, fnLoc.end.index).includes("'use no memo'") : false

async function bailouts(file: string): Promise<string[]> {
  const found: string[] = []
  const source = readFileSync(file, 'utf8')
  const logEvent = (_: string | null, event: CompilerEvent) => {
    if (event.kind !== 'CompileError' && event.kind !== 'PipelineError') return
    if (optedOut(source, event)) return
    const reason = event.detail?.reason ?? event.detail?.options?.reason ?? event.kind
    found.push(`${relative(root, file)} ${event.fnName ?? ''}: ${reason}`)
  }
  await transformAsync(source, {
    filename: file,
    babelrc: false,
    configFile: false,
    parserOpts: { plugins: ['typescript', 'jsx'] },
    plugins: [['babel-plugin-react-compiler', { panicThreshold: 'none', logger: { logEvent } }]],
  })
  return found
}

describe('react compiler', () => {
  it('compiles every component and hook', { timeout: 60_000 }, async () => {
    const all = sources.flatMap((dir) => files(join(root, dir)))
    const found = (await Promise.all(all.map(bailouts))).flat()
    expect(found).toEqual([])
  })
})
