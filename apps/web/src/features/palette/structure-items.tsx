import { useNavigate } from 'react-router'

import { PaletteGroup, PaletteItem } from '@graphed/ui'
import { liveStructures, useStructureLink } from '@/features/navigation'
import { m } from '@/paraglide/messages.js'
import { useActiveStructure } from '@/routing'

// The other structures, on the view being looked at: the rail's list, for where the rail
// isn't shown (phones) and for the keyboard.
export function StructureItems({ done }: { done: () => void }) {
  const navigate = useNavigate()
  const current = useActiveStructure()
  const linkTo = useStructureLink()
  return (
    <PaletteGroup heading={m.structures_label()}>
      {liveStructures()
        .filter(({ kind }) => kind !== current)
        .map(({ kind, icon: Icon, label }) => (
          <PaletteItem
            key={kind}
            value={`structure ${kind}`}
            keywords={[label]}
            onSelect={() => {
              done()
              void navigate(linkTo(kind))
            }}
          >
            <Icon aria-hidden />
            {label}
          </PaletteItem>
        ))}
    </PaletteGroup>
  )
}
