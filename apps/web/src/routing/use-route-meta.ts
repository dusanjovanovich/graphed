import { useLocation } from 'react-router'

import { usePageMeta, type PageMeta } from '@graphed/hooks'

// the site's address (apps/web/.env); empty in tests and local builds
const SITE = import.meta.env.VITE_SITE_URL ?? ''

// usePageMeta for a route: the title and description it's given, and the
// canonical address of the path shown, so each page points at itself
// (the build writes the same into each route's HTML, build/route-heads.ts).
export function useRouteMeta(meta: Omit<PageMeta, 'canonical'>): void {
  const { pathname } = useLocation()
  usePageMeta({ ...meta, canonical: SITE ? `${SITE}${pathname}` : undefined })
}
