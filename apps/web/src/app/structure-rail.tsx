import { Link } from 'react-router'
import { Keyboard } from 'lucide-react'

import { AppRail, RailItem } from '@graphed/ui'
import { useShellDialogs } from '@/features/help'
import { liveStructures, useStructureLink } from '@/features/navigation'
import { m } from '@/paraglide/messages.js'
import { useCurrentView, useStructure } from '@/routing'
import { warmStructure } from './lazy-routes'

// The structures, down the left (desktop): the ones the app has, then the
// rest marked "soon". The keyboard reference sits at the bottom.
export function StructureRail() {
  const dialogs = useShellDialogs()
  const structure = useStructure()
  const linkTo = useStructureLink()
  const view = useCurrentView()
  return (
    <AppRail
      label={m.structures_label()}
      className="transition-still-rail max-md:hidden"
      footer={
        <RailItem
          icon={Keyboard}
          label={m.shortcuts_rail()}
          onClick={() => dialogs.open('shortcuts')}
          onPointerEnter={() => dialogs.warm('shortcuts')}
          onFocus={() => dialogs.warm('shortcuts')}
        />
      }
    >
      {liveStructures().map(({ kind, icon, label }) => (
        <RailItem
          key={kind}
          asChild
          icon={icon}
          label={label}
          active={structure === kind}
          current="true"
          onPointerEnter={() => warmStructure(kind, view)}
          onFocus={() => warmStructure(kind, view)}
        >
          <Link to={linkTo(kind)} />
        </RailItem>
      ))}
    </AppRail>
  )
}
