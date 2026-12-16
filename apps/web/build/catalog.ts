import { readFileSync } from 'node:fs'

// a catalog's texts by key; a key it lacks reads as undefined
export type Catalog = Readonly<Record<string, string | undefined>>

// A message catalog's plain texts, by key: plural forms and the schema
// left out. Nothing for a file that isn't a catalog.
export function readCatalog(path: string): Catalog {
  const catalog: unknown = JSON.parse(readFileSync(path, 'utf8'))
  if (typeof catalog !== 'object' || catalog === null) return {}
  return Object.fromEntries(
    Object.entries(catalog).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  )
}

// a structure's kind as message keys spell it: union-find as unionFind
export const messageKey = (kind: string) =>
  kind.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())
