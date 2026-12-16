import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { Plugin } from 'vite'

import { isAppRoute } from './sw-navigation.ts'

// Files that should not be precached. index.html is cached as '/', the
// URL every navigation is answered from.
const SKIP = new Set(['_headers', 'sw.js', 'index.html'])

// Pictures only the landing page and link previews show (the screenshots,
// both themes, and the social image): cached the first time they're
// fetched, not on install, so installing doesn't download them. The app
// itself never needs them offline.
const cachedOnUse = (file: string) =>
  /\.(webp|png|jpe?g)$/.test(file) && !file.startsWith('/icons/')

// What the service worker caches on install, and what it caches on first
// use, from every file the build and public/ ship.
export function splitCache(files: readonly string[]) {
  const all = [...new Set(['/', ...files])].toSorted()
  return {
    precache: all.filter((file) => !cachedOnUse(file)),
    onUse: all.filter(cachedOnUse),
  }
}

function publicFiles(dir: string, base = ''): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    const url = `${base}/${name}`
    return statSync(path).isDirectory() ? publicFiles(path, url) : SKIP.has(name) ? [] : [url]
  })
}

// The landing screenshots (dark) as the manifest's screenshots, for the
// richer install dialog. Their names are hashed, so they're added after the
// build. Captions are the English alt texts of the landing page.
export function withScreenshots(
  manifest: Record<string, unknown>,
  files: readonly string[],
  captions: Readonly<Record<string, string>>,
) {
  const screenshots = ['build', 'run', 'learn'].flatMap((shot) => {
    const file = files.find((f) => new RegExp(`^assets/${shot}-dark-[\\w-]+\\.webp$`).test(f))
    return file
      ? [
          {
            src: `/${file}`,
            sizes: '1440x900',
            type: 'image/webp',
            form_factor: 'wide',
            label: captions[`landing_${shot}Shot`] ?? shot,
          },
        ]
      : []
  })
  return { ...manifest, screenshots }
}

function addScreenshots(dir: string, files: readonly string[]) {
  const path = join(dir, 'manifest.webmanifest')
  const manifest: unknown = JSON.parse(readFileSync(path, 'utf8'))
  const captions: unknown = JSON.parse(
    readFileSync(join(import.meta.dirname, '../messages/en.json'), 'utf8'),
  )
  if (typeof manifest !== 'object' || manifest === null) return
  if (typeof captions !== 'object' || captions === null) return
  const texts = Object.fromEntries(
    Object.entries(captions).filter((e): e is [string, string] => typeof e[1] === 'string'),
  )
  writeFileSync(
    path,
    `${JSON.stringify(withScreenshots({ ...manifest }, files, texts), null, 2)}\n`,
  )
}

// Writes dist/sw.js: build/service-worker.js with the files to precache
// and those to cache on first use, and a version that changes whenever any file does. No
// Workbox: its current release pulls in a dependency our supply-chain
// policy rejects, and a static app needs only a precache.
export function pwaPlugin(): Plugin {
  let publicDir = ''
  return {
    name: 'graphed:pwa',
    apply: 'build',
    configResolved(config) {
      publicDir = config.publicDir
    },
    // after every file is written, index.html included
    writeBundle(options, bundle) {
      addScreenshots(options.dir ?? 'dist', Object.keys(bundle))
      const built = Object.keys(bundle)
        .filter((file) => !file.endsWith('.map') && !SKIP.has(file))
        .map((file) => `/${file}`)
      const { precache, onUse } = splitCache([...built, ...publicFiles(publicDir)])
      // the version changes whenever any shipped byte does: every built file
      // (index.html included) and every public/ file, which keep their names
      const hash = createHash('sha256')
      for (const [file, output] of Object.entries(bundle)) {
        hash.update(file)
        hash.update(output.type === 'chunk' ? output.code : output.source)
      }
      for (const file of publicFiles(publicDir)) {
        hash.update(file)
        hash.update(readFileSync(join(publicDir, file)))
      }
      const template = readFileSync(join(import.meta.dirname, 'service-worker.js'), 'utf8')
      writeFileSync(
        join(options.dir ?? 'dist', 'sw.js'),
        template
          .replace('__VERSION__', hash.digest('hex').slice(0, 12))
          .replace('__PRECACHE__', JSON.stringify(precache))
          .replace('__ON_USE__', JSON.stringify(onUse))
          .replace('__IS_APP_ROUTE__', `(${isAppRoute.toString()})`),
      )
    },
  }
}
