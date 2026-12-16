import { Pin, PinOff } from 'lucide-react'

import { DropdownMenuItem } from '@graphed/ui'
import { useCanvas } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'

// Pins a node where it is, or releases its pin: in every canvas's menu.
export function PinItem({ id }: { id: string }) {
  const { layout } = useCanvas()
  const pinned = layout.isPinned(id)
  const Icon = pinned ? PinOff : Pin
  return (
    <DropdownMenuItem onSelect={() => (pinned ? layout.unpin(id) : layout.pin(id))}>
      <Icon aria-hidden />
      {pinned ? m.inspector_unpin() : m.canvas_menuPin()}
    </DropdownMenuItem>
  )
}
