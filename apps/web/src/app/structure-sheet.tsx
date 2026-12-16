import { useState } from 'react'
import { Link } from 'react-router'
import { Check } from 'lucide-react'

import {
  Button,
  RailItem,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Stack,
} from '@graphed/ui'
import { liveStructures, useStructureLink } from '@/features/navigation'
import { m } from '@/paraglide/messages.js'
import { useActiveStructure, useCurrentView } from '@/routing'

import { warmStructure } from './lazy-routes'

// On phones, where the structures rail doesn't fit: the bottom bar's first
// item shows the structure on screen and opens a sheet with the same list
// as the rail, the ones the app has, then the ones to come.
export function StructureBarItem() {
  const structure = useActiveStructure()
  const [open, setOpen] = useState(false)
  const linkTo = useStructureLink()
  const view = useCurrentView()
  const live = liveStructures()
  const current = live.find((item) => item.kind === structure) ?? live[0]!
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <RailItem icon={current.icon} label={current.label} aria-haspopup="dialog" />
      </SheetTrigger>
      <SheetContent side="bottom" closeLabel={m.shortcuts_close()} className="gap-stack p-gutter">
        <SheetHeader className="p-0">
          <SheetTitle>{m.structures_label()}</SheetTitle>
        </SheetHeader>
        <Stack as="ul" gap="1">
          {live.map(({ kind, icon: Icon, label }) => (
            <li key={kind}>
              <Button
                asChild
                variant="ghost"
                className="w-full justify-start"
                aria-current={kind === structure ? 'true' : undefined}
              >
                <Link
                  to={linkTo(kind)}
                  onClick={() => setOpen(false)}
                  onPointerEnter={() => warmStructure(kind, view)}
                  onFocus={() => warmStructure(kind, view)}
                >
                  <Icon aria-hidden />
                  {label}
                  {kind === structure && <Check aria-hidden className="ml-auto" />}
                </Link>
              </Button>
            </li>
          ))}
        </Stack>
      </SheetContent>
    </Sheet>
  )
}
