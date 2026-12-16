import { useLocation, useParams } from 'react-router'

import { useCanvas } from '@graphed/viz'
import { useActiveStructure, useCurrentView } from '@/routing'
import { useAppStore } from '@/store'

import type { Context } from './link'
import { loadLink } from './load'

export interface ShareLink {
  url: string
  // too long to share as a link; offer the JSON file instead
  tooLarge: boolean
}

// Where the shared run comes from: the structure on screen, its layout,
// and in Run the algorithm.
// Read when asked, not subscribed.
export function useShareContext(): () => Context {
  const canvas = useCanvas()
  const view = useCurrentView()
  const structure = useActiveStructure()
  const { algorithm } = useParams()
  return () => ({
    structure,
    positions: canvas.layout.positions(),
    algorithm: view === 'run' ? algorithm : undefined,
  })
}

// Builds the link to the current view, with the share hash.
export function useShareLink(): () => Promise<ShareLink> {
  const store = useAppStore()
  const context = useShareContext()
  const { pathname } = useLocation()
  return async () => {
    const { hashFor } = await loadLink()
    const { hash, tooLarge } = await hashFor(store.getState(), context())
    return { url: `${location.origin}${pathname}#${hash}`, tooLarge }
  }
}
