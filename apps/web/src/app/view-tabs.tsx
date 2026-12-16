import { NavLink } from 'react-router'

import { AppRail, NavTab, NavTabs, RailItem } from '@graphed/ui'
import { useLastAlgorithm, viewItems } from '@/features/navigation'
import { m } from '@/paraglide/messages.js'
import { useActiveStructure, useCurrentView, type View } from '@/routing'

import { StructureBarItem } from './structure-sheet'
import { loadBuild, loadLearn, loadRun, preload } from './lazy-routes'

// starts loading a view's code before the click
const warm: Record<View, () => void> = {
  build: preload(loadBuild),
  run: preload(loadRun),
  learn: preload(loadLearn),
}

// NavLinks: their own aria-current agrees with our `active`, since each
// tab links to the address on screen (the view and its algorithm). Plain
// Links were tried: the views then lose keyboard readiness for a frame
// after a switch (e2e: "keeps Build as it was after a visit to Run").

// Build, Run and Learn as tabs in the top bar (desktop): real links, so
// middle-click, "copy link" and back/forward work.
export function ViewTabs() {
  const current = useCurrentView()
  const algorithm = useLastAlgorithm()
  const structure = useActiveStructure()
  return (
    <NavTabs label={m.rail_label()}>
      {viewItems(structure, algorithm).map((item) => (
        <NavTab key={item.view} asChild active={current === item.view}>
          <NavLink to={item.to} onPointerEnter={warm[item.view]} onFocus={warm[item.view]}>
            {item.label}
          </NavLink>
        </NavTab>
      ))}
    </NavTabs>
  )
}

// The same views as a bottom bar on phones, where the top bar has no room,
// after the structure on screen (the rail's job on wider screens).
export function ViewBar() {
  const current = useCurrentView()
  const algorithm = useLastAlgorithm()
  const structure = useActiveStructure()
  return (
    <AppRail label={m.rail_label()} className="md:hidden">
      <StructureBarItem />
      {viewItems(structure, algorithm).map((item) => (
        <RailItem
          key={item.view}
          asChild
          icon={item.icon}
          label={item.label}
          active={current === item.view}
        >
          <NavLink to={item.to} onPointerEnter={warm[item.view]} onFocus={warm[item.view]} />
        </RailItem>
      ))}
    </AppRail>
  )
}
