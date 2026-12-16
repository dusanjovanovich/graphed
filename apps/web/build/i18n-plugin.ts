import { existsSync } from 'node:fs'
import { join } from 'node:path'

import type { Plugin } from 'vite'

import {
  assertMessageModules,
  compileMessages,
  devParaglideOptions,
  paraglideOptions,
} from './i18n.ts'

const root = join(import.meta.dirname, '../../..')
const outdir = join(import.meta.dirname, '..', paraglideOptions.outdir)
// inside outdir, so everything that skips the compiled messages skips it too
const devOutdir = join(import.meta.dirname, '..', devParaglideOptions.outdir)
const isOutput = (file: string) => file.startsWith(outdir)

// a message catalog or the Cyrillic overrides, not a file the compile
// writes: sr-Cyrl is transliterated, and the output's messages/package.json
// would set off a compile loop
export const isSource = (file: string) =>
  /[\\/]messages[\\/][\w-]+(?:\.overrides)?\.json$/.test(file) &&
  !file.endsWith('sr-Cyrl.json') &&
  !isOutput(file)

// Messages are compiled before every build and dev start, and again in dev
// whenever a message file changes. A compile rewrites its output file by
// file, so the dev server doesn't watch the output (it would read a file
// half written): it forgets what it had transformed and reloads the page
// once the compile is done.
// The dev server compiles a module per language into its own folder and
// serves the app's `@/paraglide/` imports from there: a page then loads a
// few message files instead of one per message. The build keeps a module
// per message, so each chunk carries only the messages it calls, and fails
// if it would bundle the dev server's.
// Tests don't compile: Turbo's i18n task did, once for every project.
export function i18nPlugin(): Plugin {
  let command: 'build' | 'serve' | 'test' = 'build'
  return {
    name: 'graphed:i18n',
    config(_, env) {
      command = process.env['VITEST'] ? 'test' : env.isPreview ? 'build' : env.command
      if (command !== 'serve') return
      return {
        // before the app's `@` alias: Vite puts a plugin's aliases first
        resolve: { alias: [{ find: /^@\/paraglide\//, replacement: `${devOutdir}/` }] },
        server: { watch: { ignored: [`${outdir}/**`] } },
      }
    },
    async buildStart() {
      if (command === 'serve') return compileMessages(devParaglideOptions)
      if (command === 'build') {
        await compileMessages()
        return assertMessageModules(outdir)
      }
      if (!existsSync(join(outdir, 'messages.js')))
        throw new Error('The messages are not compiled: run pnpm i18n (Turbo runs it before tests)')
    },
    load(id) {
      if (command === 'build' && id.startsWith(devOutdir))
        this.error(`${id} is the dev server's messages (a module per language): never bundled`)
    },
    configureServer(server) {
      server.watcher.add([
        join(import.meta.dirname, '../messages'),
        join(root, 'packages/engine/src'),
      ])
      server.watcher.on('change', (file) => {
        if (!isSource(file)) return
        compileMessages(devParaglideOptions).then(
          () => {
            server.environments.client.moduleGraph.invalidateAll()
            server.ws.send({ type: 'full-reload' })
          },
          (error: unknown) => server.config.logger.error(String(error)),
        )
      })
    },
  }
}
