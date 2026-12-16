import { useState, type ReactNode } from 'react'

import { useActiveStructure, useMatchedAlgorithm, type StructureKind } from '@/routing'

import { LastAlgorithms } from '@/features/navigation'

// The algorithm each structure last showed, for the tabs' links and the
// structure links (Run and Learn keep it while another view shows). It's
// kept per structure, so another structure's links don't use it.
export function LastAlgorithmProvider({ children }: { children: ReactNode }) {
  const structure = useActiveStructure()
  const matched = useMatchedAlgorithm()
  const [last, setLast] = useState<ReadonlyMap<StructureKind, string>>(new Map())
  // updated while rendering, like the view host: the links below already
  // see the algorithm the address shows
  let current = last
  if (matched !== undefined && last.get(structure) !== matched) {
    current = new Map(last).set(structure, matched)
    setLast(current)
  }
  return <LastAlgorithms value={current}>{children}</LastAlgorithms>
}
