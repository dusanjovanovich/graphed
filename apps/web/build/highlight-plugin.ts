import { readFile } from 'node:fs/promises'

import type { Plugin } from 'vite'

import { highlightListing, type Language } from './highlight.ts'
import { headersOf, highlightImplementation, starterTexts } from './implementation.ts'

const QUERY = '?highlight'
// a structure's whole C++ implementation, from the engine's manifest
const CPP = '?cpp'
// its starter, as plain text
const STARTER = '?starter'
const LANGUAGES: Partial<Record<string, Language>> = {
  ts: 'typescript',
  py: 'python',
  cpp: 'cpp',
  h: 'cpp',
}

// `import listing from './bfs.py?highlight'`: the listing's lines,
// highlighted while building (highlight.ts), as a plain data module.
// `import tree from '@graphed/engine/implementations/tree/index.ts?cpp'`:
// the tree's headers, cut into sections and highlighted (implementation.ts);
// with `?starter`, its starter's headers as they are on disk.
export function highlightPlugin(): Plugin {
  return {
    name: 'graphed:highlight',
    enforce: 'pre',
    async load(id) {
      if (id.endsWith(CPP)) {
        const manifest = id.slice(0, -CPP.length)
        this.addWatchFile(manifest)
        for (const header of await headersOf(manifest)) this.addWatchFile(header)
        const data = await highlightImplementation(manifest)
        return { code: `export default ${JSON.stringify(data)}`, map: null }
      }
      if (id.endsWith(STARTER)) {
        const manifest = id.slice(0, -STARTER.length)
        this.addWatchFile(manifest)
        const starter = await starterTexts(manifest)
        return { code: `export default ${JSON.stringify(starter)}`, map: null }
      }
      if (!id.endsWith(QUERY)) return null
      const file = id.slice(0, -QUERY.length)
      const language = LANGUAGES[file.split('.').pop() ?? '']
      if (!language) throw new Error(`highlight: no grammar for ${file}`)
      this.addWatchFile(file)
      const lines = await highlightListing(await readFile(file, 'utf8'), language)
      return { code: `export default ${JSON.stringify(lines)}`, map: null }
    },
  }
}
