import { createContext, use } from 'react'

import { useActiveStructure, type StructureKind } from '@/routing'

// The algorithm each structure last had in the address (Run or Learn), so
// the view tabs and structure links go back to it. Kept by the shell, not
// the store: the player's selectors would bring the engine into the first
// load.
export const LastAlgorithms = createContext<ReadonlyMap<StructureKind, string>>(new Map())

// The structure's last algorithm; without one, the active structure's.
export function useLastAlgorithm(kind?: StructureKind): string | undefined {
  const active = useActiveStructure()
  return use(LastAlgorithms).get(kind ?? active)
}
