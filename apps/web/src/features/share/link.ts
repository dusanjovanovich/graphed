import type { UnknownAction } from '@reduxjs/toolkit'

import { IMPORT_LIMITS } from '@graphed/engine'
import type { Point } from '@graphed/viz'
import { findAlgorithm, loadAlgorithms } from '@/lib/algorithms'
import type { RootState } from '@/store'
import type { StructureKind } from '@/routing'
import { documentLoaded, loadDocument, selectLoadedDocument } from '@/store/document'
import { selectPosition, selectSharedRun, sharedRunOpened } from '@/store/player'

import { decodeShare, encodeShare, MAX_LINK_HASH, type DecodeFailure } from './codec'
import { fromFile, toFile } from './file'
import type { Shared, SharedRun } from './payload'

// The share logic, loaded on first use (opening the Share menu, or a page
// with a share hash), so the codec, its schema and the player store stay
// out of the initial JS.

export interface Context {
  // the structure on screen
  structure: StructureKind
  positions: ReadonlyMap<string, Point>
  // the algorithm, when shared from Run
  algorithm: string | undefined
}

// what would be shared right now
function sharedNow(state: RootState, { structure, positions, algorithm }: Context): Shared {
  const run = algorithm ? selectSharedRun(state, algorithm) : undefined
  return { document: selectLoadedDocument(state, structure), positions, run }
}

export async function hashFor(state: RootState, context: Context) {
  const hash = await encodeShare(sharedNow(state, context))
  return { hash, tooLarge: hash.length > MAX_LINK_HASH }
}

// the JSON file of what would be shared right now
export const fileFor = (state: RootState, context: Context) => toFile(sharedNow(state, context))

export type Opened =
  | {
      ok: true
      // the structure the link opens, to show it
      structure: StructureKind
      positions: ReadonlyMap<string, Point>
      actions: UnknownAction[]
    }
  | { ok: false; reason: DecodeFailure }

// A link as what to do: where the nodes go, and the actions to dispatch.
export async function openHash(hash: string): Promise<Opened> {
  const result = await decodeShare(hash)
  if (!result.ok) return result
  // the link's structure's document joins the store first, and the run
  // names one of its algorithms
  const { kind } = result.shared.document
  await Promise.all([loadDocument(kind), loadAlgorithms(kind)])
  return { ok: true, ...opening(result.shared) }
}

// A file as what to do, the same as a link: it holds the same data.
export async function openFile(text: string): Promise<Opened> {
  if (text.length > IMPORT_LIMITS.chars) return { ok: false, reason: 'tooLarge' }
  const shared = fromFile(text)
  if (!shared) return { ok: false, reason: 'corrupt' }
  const { kind } = shared.document
  await Promise.all([loadDocument(kind), loadAlgorithms(kind)])
  return { ok: true, ...opening(shared) }
}

// A run names a known algorithm of the link's structure and only its
// options; anything else is dropped, and the link opens with just its
// structure. The option values are
// checked when the trace is recorded. (Here, not in the payload: the
// algorithms load with the link, not with Import.)
function knownRun(run: SharedRun | undefined, kind: StructureKind): SharedRun | undefined {
  const algorithm = run && findAlgorithm(run.algorithm)
  if (!run || algorithm?.structure.kind !== kind) return undefined
  const options = Object.fromEntries(
    Object.entries(run.options).filter(([key]) => Object.hasOwn(algorithm.options, key)),
  )
  return { algorithm: algorithm.id, options, step: run.step }
}

// What a link, a file or a saved session holds, as what to do with it.
export function opening({ document, positions, run: shared }: Shared) {
  const actions: UnknownAction[] = [documentLoaded(document)]
  const run = knownRun(shared, document.kind)
  if (run) {
    actions.push(
      sharedRunOpened({
        algorithm: run.algorithm,
        structure: document.kind,
        options: run.options,
        index: run.step,
      }),
    )
  }
  return { structure: document.kind, positions, actions }
}

// The step a picture of Run shows, as the player counts it (1-based, over
// the visible steps). Here, so the player's selectors stay out of the shell.
export function visibleStep(state: RootState, algorithm: string): number {
  return selectPosition(state, algorithm).index + 1
}
