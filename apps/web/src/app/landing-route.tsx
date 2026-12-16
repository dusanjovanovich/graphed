import { useEffect } from 'react'

import { LandingPage } from '@/features/landing'

import { releaseFirstFrame } from './first-frame'
import { loadBuild, loadShell, preload, whenIdle } from './lazy-routes'
import { ShellControls } from './shell-controls'

// The landing page with the app's language and theme menus. Once the page
// is idle (or soon, where browsers can't say) it fetches the shell and
// Build, so "Open the app" is instant.
export function LandingRoute() {
  // after the page's own effects (the world's camera has painted): the
  // first frame hands over
  useEffect(releaseFirstFrame, [])
  useEffect(
    () =>
      whenIdle(() => {
        preload(loadShell)()
        preload(loadBuild)()
      }),
    [],
  )
  return <LandingPage controls={<ShellControls />} />
}
