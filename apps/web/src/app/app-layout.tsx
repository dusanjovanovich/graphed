import { useEffect } from 'react'
import { useNavigation } from 'react-router'

import { LoadingBar, SkipLink, Stack } from '@graphed/ui'
import { CanvasScope } from '@graphed/viz'
import { useShortcuts } from '@/features/editor'
import { ShellDialogsProvider } from '@/features/help'
import { ShareLinkNotice, useSession } from '@/features/share'
import { m } from '@/paraglide/messages.js'
import { InstallHint, UpdateNotice } from '@/pwa'
import { useActiveStructure } from '@/routing'

import { releaseFirstFrame } from './first-frame'
import { LastAlgorithmProvider } from './last-algorithm'
import { ShellTopBar } from './shell-top-bar'
import { StructureRail } from './structure-rail'
import { ViewBar } from './view-tabs'
import { ViewHost } from './view-host'

// Read by the route before the shell first renders: exported from here so
// it arrives in the shell's own chunk.
// oxlint-disable-next-line react/only-export-components -- not a component: the route awaits it with this chunk
export { readSession } from '@/features/share'

// The frame around every view: the top bar with the view tabs, the
// structures rail and the view itself (the route's <Outlet/>); on phones
// the views move to a bottom bar.
export function AppLayout() {
  // each structure keeps its own layout and camera
  const structure = useActiveStructure()
  // the shell stands where the page's first frame did
  useEffect(releaseFirstFrame, [])
  return (
    <CanvasScope scope={structure}>
      <ShellDialogsProvider>
        <LastAlgorithmProvider>
          <Shell />
        </LastAlgorithmProvider>
      </ShellDialogsProvider>
    </CanvasScope>
  )
}

function Shell() {
  useShortcuts()
  useSession()
  // a lazy view's code or a loader is running; the current view stays on
  // screen meanwhile. Every navigation passes through this state, mostly
  // for a moment: the bar shows only once a wait lasts (LoadingBar).
  const loading = useNavigation().state === 'loading'
  return (
    <Stack className="relative h-dvh">
      <SkipLink>{m.route_skipToContent()}</SkipLink>
      <ShellTopBar />
      {/* over the view's top edge, so it never moves the layout */}
      {loading && (
        <LoadingBar label={m.route_loading()} className="absolute inset-x-0 top-topbar z-30" />
      )}
      <UpdateNotice />
      <InstallHint />
      <ShareLinkNotice />
      <Stack grow className="flex-col-reverse md:flex-row">
        <StructureRail />
        <ViewBar />
        {/* the skip link's target: focusable, so focus lands inside */}
        <Stack as="main" id="main" tabIndex={-1} grow className="min-w-0 outline-none">
          <ViewHost />
        </Stack>
      </Stack>
    </Stack>
  )
}
