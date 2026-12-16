import { useDeferredValue, useState } from 'react'

import {
  detectFormat,
  IMPORT_LIMITS,
  parseEdgeList,
  parseMatrix,
  tooLarge,
  tooLargeToImport,
  type Graph,
  type ImportFormat,
  type Message,
} from '@graphed/engine'
import type { Point } from '@graphed/viz'
import { graphFromFile } from '@/features/share'

export type FormatChoice = 'auto' | ImportFormat

export type Draft =
  | { kind: 'empty' }
  | { kind: 'error'; error: Message }
  // not a Graphed JSON file (an app text, not an engine one)
  | { kind: 'badJson' }
  | {
      kind: 'graph'
      graph: Graph
      format: ImportFormat
      // a JSON file keeps its layout
      positions: ReadonlyMap<string, Point> | undefined
    }

// The import dialog's text, the chosen format and what they parse to. The
// parse follows the text a beat behind (useDeferredValue), so typing in a
// long paste stays smooth.
export function useImportDraft() {
  const [text, setTextState] = useState('')
  const [choice, setChoice] = useState<FormatChoice>('auto')
  // a file too large to import is refused before it's read
  const [fileTooLarge, setFileTooLarge] = useState(false)
  const draft = parseDraft(useDeferredValue(text), choice)
  const setText = (next: string) => {
    setFileTooLarge(false)
    setTextState(next)
  }
  const openFile = async (file: File) => {
    if (file.size > IMPORT_LIMITS.chars) setFileTooLarge(true)
    else setText(await file.text())
  }
  // what Import takes: the text as it is now, which the deferred draft may
  // not have caught up with yet
  const final = () => parseDraft(text, choice)
  return { text, setText, openFile, fileTooLarge, choice, setChoice, draft, final }
}

function parseDraft(text: string, choice: FormatChoice): Draft {
  if (!text.trim()) return { kind: 'empty' }
  // capped before any format reads it: a long paste can't freeze the page
  const capped = tooLarge()
  if (tooLargeToImport(text) && !capped.ok) return { kind: 'error', error: capped.error }
  const format = choice === 'auto' ? detectFormat(text) : choice
  if (format === 'json') {
    const file = graphFromFile(text)
    return file
      ? { kind: 'graph', graph: file.structure, format, positions: file.positions }
      : { kind: 'badJson' }
  }
  const result = format === 'matrix' ? parseMatrix(text) : parseEdgeList(text)
  return result.ok
    ? { kind: 'graph', graph: result.graph, format, positions: undefined }
    : { kind: 'error', error: result.error }
}
