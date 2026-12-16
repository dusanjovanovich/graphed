import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement, type ReactNode } from 'react'
import * as runtime from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'

import { evaluate } from '@mdx-js/mdx'

import { messageKey, readCatalog } from './catalog.ts'
import { STRUCTURES } from './site.ts'

// A note as plain HTML at build time, for the Learn pages: its title and
// whole text for readers without JavaScript. Notes are the English ones;
// the components the app passes in are stood in for by plain text. A C++
// page's note (cpp-<kind>) keeps its headings and paragraphs; its code
// and buttons are left out, so the page stays small.

const root = join(import.meta.dirname, '../../..')
const notes = join(import.meta.dirname, '../src/features/note/notes')

// the C++ page's heading, from the app's English messages
function cppTitle(kind: string): string {
  const title = readCatalog(join(root, 'apps/web/messages/en.json'))[`cpp_${messageKey(kind)}Title`]
  if (title === undefined) throw new Error(`note: no title for the ${kind} C++ page`)
  return title
}

// the algorithm's name, from the engine's English messages
function nameOf(id: string): string {
  for (const kind of Object.keys(STRUCTURES)) {
    const path = join(root, `packages/engine/src/algorithms/${kind}/messages/en.json`)
    const name = readCatalog(path)[`${id}_name`]
    if (name !== undefined) return name
  }
  throw new Error(`note: no name for ${id}`)
}

const components = {
  Complexity: ({ time, space }: { time?: string; space?: string }) =>
    createElement('p', null, `Time: ${time ?? ''}. Space: ${space ?? ''}.`),
  TryIt: (): ReactNode => null,
  AlgorithmHeading: ({ id }: { id: string }) => createElement('h3', null, nameOf(id)),
  Code: (): ReactNode => null,
  RunLink: (): ReactNode => null,
  CopyStarter: (): ReactNode => null,
}

const CPP = /^cpp-([\w-]+)$/

export async function renderNote(id: string): Promise<{ title: string; html: string }> {
  const source = readFileSync(join(notes, id, 'en.mdx'), 'utf8')
  const { default: Note } = await evaluate(source, { ...runtime, development: false })
  const html = renderToStaticMarkup(createElement(Note, { components }))
  const kind = CPP.exec(id)?.[1]
  return { title: kind ? cppTitle(kind) : nameOf(id), html }
}
