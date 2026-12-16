import { redirect, type LoaderFunctionArgs } from 'react-router'

import type { AnyAlgorithm } from '@graphed/engine'
import { algorithmsFor, findAlgorithm, loadAlgorithms } from '@/lib/algorithms'

import { defaultStructure, paths, structureOf, type StructureKind } from './paths'

// Finds the route's algorithm among its structure's, once they've loaded:
// it must work on the address's structure; a missing, unknown or other
// structure's algorithm redirects to the structure's first one, keeping
// the view, and a structure with none yet goes to its Build.
function resolveAlgorithm(
  path: (kind: StructureKind, algorithm: string) => string,
  kind: StructureKind,
  id: string,
): { algorithm: AnyAlgorithm } {
  const algorithm = findAlgorithm(id)
  if (algorithm?.structure.kind === kind) return { algorithm }
  const first = algorithmsFor(kind)[0]
  // oxlint-disable-next-line only-throw-error -- React Router's redirect idiom
  throw redirect(first ? path(kind, first.id) : paths.build(kind))
}

// The loader of a view with an :algorithm parameter (Run, Learn). It loads
// the structure's algorithms and `ready` (their texts) first, then starts
// what the view shows for its algorithm (`prepare`: a note, its code).
// With `wait`, the navigation waits for that too, so the view arrives
// whole; without, it only starts it. Views read the algorithm with
// useAlgorithm().
export function algorithmRoute(
  path: (kind: StructureKind, algorithm: string) => string,
  prepare: (algorithm: string) => Promise<unknown>,
  { wait, ready }: { wait: boolean; ready: (kind: StructureKind) => Promise<unknown> },
) {
  return async ({ params, request }: LoaderFunctionArgs) => {
    const kind = structureOf(new URL(request.url).pathname) ?? defaultStructure
    await Promise.all([loadAlgorithms(kind), ready(kind)])
    const data = resolveAlgorithm(path, kind, params['algorithm'] ?? '')
    const prepared = prepare(data.algorithm.id)
    if (wait) await prepared
    return data
  }
}
