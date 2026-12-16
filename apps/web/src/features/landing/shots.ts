import type { Screenshot } from '@graphed/ui'
import type { StructureKind } from '@/routing'

// Screenshots of the app, made by `pnpm --filter @graphed/web screenshots`
// (scripts/screenshots.ts): 1440 × 900 and 720 × 450, in both themes.
const files = import.meta.glob<string>('./shots/*.webp', { eager: true, import: 'default' })

const file = (name: string): string => {
  const url = files[`./shots/${name}.webp`]
  if (url === undefined) throw new Error(`No screenshot ${name}: run the screenshots script`)
  return url
}

const shot = (name: string): Screenshot => ({
  dark: file(`${name}-dark`),
  light: file(`${name}-light`),
  width: 1440,
  height: 900,
  small: { dark: file(`${name}-dark-720`), light: file(`${name}-light-720`), width: 720 },
})

export const shots = {
  build: shot('build'),
  run: shot('run'),
  learn: shot('learn'),
  cpp: shot('cpp'),
} satisfies Record<string, Screenshot>

// One per structure, each loaded when its card shows it, so they aren't
// preloaded with the ones above.
export const structureShots = {
  graph: shot('structure-graph'),
  tree: shot('structure-tree'),
  heap: shot('structure-heap'),
  btree: shot('structure-btree'),
  trie: shot('structure-trie'),
  huffman: shot('structure-huffman'),
  'union-find': shot('structure-union-find'),
  'segment-tree': shot('structure-segment-tree'),
} satisfies Record<StructureKind, Screenshot>
