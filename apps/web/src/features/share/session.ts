import type { Point } from '@graphed/viz'
import { loadAlgorithms } from '@/lib/algorithms'
import type { StructureKind } from '@/routing'
import type { RootState } from '@/store'
import { documentKinds, loadDocument, selectLoadedDocument } from '@/store/document'
import { selectSharedRun } from '@/store/player'

import { isRecord } from './checks'
import { opening, type Opened } from './link'
import { fromPayload, toPayload, type Payload } from './payload'

// What a tab keeps of its structures, so a reload (or a swipe back by
// mistake) brings them back: each structure opened, where its nodes are, and
// the run on screen with its step. Written as a share link's payloads, so
// reading it back checks it like a link; kept in the tab's own session
// storage, which closing the tab forgets.

// more than this isn't kept (the largest structures are far below it)
const MAX_SESSION_CHARS = 400_000

export interface SessionContext {
  // the structure on screen, and its algorithm when in Run
  structure: StructureKind
  algorithm: string | undefined
  positionsOf: (kind: StructureKind) => ReadonlyMap<string, Point>
}

// The session as text, or null when it is too large to keep.
export function sessionOf(
  state: RootState,
  { structure, algorithm, positionsOf }: SessionContext,
): string | null {
  const saved: Partial<Record<StructureKind, Payload>> = {}
  for (const kind of documentKinds) {
    // a structure whose document never joined the store is as it starts
    if (kind !== 'graph' && state.document[kind] === undefined) continue
    saved[kind] = toPayload({
      document: selectLoadedDocument(state, kind),
      positions: positionsOf(kind),
      run: kind === structure && algorithm ? selectSharedRun(state, algorithm) : undefined,
    })
  }
  const text = JSON.stringify(saved)
  return text.length > MAX_SESSION_CHARS ? null : text
}

export type Restored = Extract<Opened, { ok: true }>

// A saved session as what to do, one entry per structure it could read.
// Anything else in it is left out: the text is as untrusted as a link.
export async function openSession(text: string): Promise<Restored[]> {
  let saved: unknown
  try {
    saved = JSON.parse(text)
  } catch {
    return []
  }
  if (!isRecord(saved)) return []
  const read = Object.values(saved).flatMap((payload) => fromPayload(payload) ?? [])
  // each structure's document joins the store before anything is dispatched
  // to it, and a run names one of its algorithms
  await Promise.all(
    read.flatMap(({ document: { kind }, run }) =>
      run ? [loadDocument(kind), loadAlgorithms(kind)] : [loadDocument(kind)],
    ),
  )
  return read.map((shared): Restored => {
    const { structure, positions, actions } = opening(shared)
    return { ok: true, structure, positions, actions }
  })
}
