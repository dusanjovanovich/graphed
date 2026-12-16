import { useLocation } from 'react-router'

import { isCppPage, paths, useCurrentView, type StructureKind, type View } from '@/routing'

import { LastAlgorithms } from './last-algorithm'
import { use } from 'react'

// Where a link to a structure goes: the view being looked at is kept (Run
// and Learn on the algorithm last shown for that structure, else its first;
// Learn's C++ page on that structure's), and Build is the way in from
// anywhere else.
export function structureLink(
  kind: StructureKind,
  view: View | null,
  algorithm?: string,
  cpp = false,
): string {
  if (view === 'learn' && cpp) return paths.learnCpp(kind)
  if (view === 'run') return paths.run(kind, algorithm)
  if (view === 'learn') return paths.learn(kind, algorithm)
  return paths.build(kind)
}

// structureLink for the view on screen, as a function of the structure, so
// a list of links takes one hook call.
export function useStructureLink(): (kind: StructureKind) => string {
  const view = useCurrentView()
  const cpp = isCppPage(useLocation().pathname)
  const last = use(LastAlgorithms)
  return (kind) => structureLink(kind, view, last.get(kind), cpp)
}
