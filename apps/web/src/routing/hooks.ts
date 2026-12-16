import { createContext, use } from 'react'
import { useLocation, useMatches } from 'react-router'

import { defaultStructure, structureOf, viewOfHandle, type StructureKind, type View } from './paths'

// The view the matched route shows (build, run, learn), or null (not
// found, an error). Matching is the router's, so /Build is Build and
// /build/x is not found, exactly as rendered.
export function useCurrentView(): View | null {
  const matches = useMatches()
  return viewOfHandle(matches.at(-1)?.handle)
}

// The algorithm in the matched address (Run and Learn), or undefined.
export function useMatchedAlgorithm(): string | undefined {
  return useMatches().at(-1)?.params['algorithm']
}

// The structure the address is under (graph), or null outside the app's
// structures (a page not found at the top level).
export function useStructure(): StructureKind | null {
  return structureOf(useLocation().pathname)
}

// The structure a kept view last showed, set by the view host around each
// view. Null outside a view.
const ViewStructureContext = createContext<StructureKind | null>(null)
export const ViewStructure = ViewStructureContext.Provider

// The structure the app shows. Inside a view it is the structure that view
// shows (a hidden view keeps its own); elsewhere it is the address's, or
// the default one outside a structure (a page not found), so links always
// have one.
export function useActiveStructure(): StructureKind {
  const kept = use(ViewStructureContext)
  const fromUrl = useStructure()
  return kept ?? fromUrl ?? defaultStructure
}
