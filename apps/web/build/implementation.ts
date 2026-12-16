// A structure's whole C++ implementation, highlighted while building: the
// engine's manifest names the headers and the part each plays, and each
// header is cut at its section markers (parseSections), its lines
// tokenized as one file so the grammar reads them in context. The starter
// headers are a module of their own (starterTexts), as plain text.
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

// the parser alone: it has no imports, so the build's Node loads it as is
import { parseSections } from '@graphed/engine/sections'
import type { ImplementationManifest } from '@graphed/engine/implementations'

import type { CppFile, CppImplementation, CppStarter } from '../src/features/learn/cpp-data.ts'
import { tokenizeLines } from './highlight.ts'

// the manifest's headers and starters, for the dev server to watch
export const headersOf = async (manifest: string) => {
  const { files, starters } = await load(manifest)
  return [
    ...files.map((file) => join(dirname(manifest), file.path)),
    ...starters.map((path) => join(dirname(manifest), 'starters', path)),
  ]
}

// The manifest (a module with only type imports, so Node loads it too)
async function load(file: string): Promise<ImplementationManifest> {
  const module: unknown = await import(pathToFileURL(file).href)
  if (!isManifest(module)) throw new Error(`implementation: ${file} exports no manifest`)
  return module.manifest
}

function isManifest(module: unknown): module is { manifest: ImplementationManifest } {
  if (typeof module !== 'object' || module === null || !('manifest' in module)) return false
  const { manifest } = module
  return (
    typeof manifest === 'object' &&
    manifest !== null &&
    'files' in manifest &&
    'starters' in manifest
  )
}

export async function highlightImplementation(manifest: string): Promise<CppImplementation> {
  const { files, starters } = await load(manifest)
  const dir = dirname(manifest)
  return {
    files: await Promise.all(files.map((file) => highlightFile(dir, file))),
    // what the starter is made of, by its paths under the collection's
    // starters/; the text loads apart, for the copy button (starterTexts)
    starters,
  }
}

// The starter as it is on disk, to be copied whole (never shown), each
// header named by its path under the collection's starters/
export async function starterTexts(manifest: string): Promise<CppStarter[]> {
  const { starters } = await load(manifest)
  const dir = dirname(manifest)
  return Promise.all(
    starters.map(async (path) => ({
      name: path,
      text: await readFile(join(dir, 'starters', path), 'utf8'),
    })),
  )
}

async function highlightFile(
  dir: string,
  { name, role, path }: ImplementationManifest['files'][number],
): Promise<CppFile> {
  const source = await readFile(join(dir, path), 'utf8')
  const sections = parseSections(source)
  const all = source.split('\n')
  if (all.at(-1) === '') all.pop()
  const runs = await tokenizeLines(all, 'cpp')
  return {
    name,
    role,
    finalNewline: source.endsWith('\n'),
    sections: sections.map(({ name: section, startLine, indent, inClass, lines }) => ({
      name: section,
      startLine,
      indent,
      inClass,
      lines: lines.map((_, i) => runs[startLine - 1 + i] ?? []),
    })),
  }
}
