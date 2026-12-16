import { Flag } from 'lucide-react'

import { DropdownMenuItem, PointMenu } from '@graphed/ui'
import { useCanvas } from '@graphed/viz'
import { PinItem, type CanvasMenu } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { useAlgorithm } from '@/routing'
import { useAppDispatch } from '@/store'
import { optionChanged } from '@/store/player'

import { nodeOptionOf } from '../algorithm-options'

// The Run canvas's context menu: the graph can't change here, so it offers
// the view and, on a node, starting the algorithm there.
export function RunContextMenu({
  menu,
  onClose,
}: {
  menu: CanvasMenu | null
  onClose: () => void
}) {
  const canvas = useCanvas()
  const target = menu?.target
  return (
    <PointMenu at={menu?.at ?? null} onClose={onClose} label={m.canvas_menu()}>
      {target?.kind === 'node' && <StartHere id={target.id} />}
      {target?.kind === 'node' && <PinItem id={target.id} />}
      {target?.kind !== 'node' && (
        <DropdownMenuItem onSelect={() => canvas.fit(true, { glide: true })}>
          {m.commands_fit()}
        </DropdownMenuItem>
      )}
    </PointMenu>
  )
}

// Sets the algorithm's node option (its start) to this node, when it has one.
function StartHere({ id }: { id: string }) {
  const algorithm = useAlgorithm()
  const dispatch = useAppDispatch()
  const option = nodeOptionOf(algorithm)
  if (option === undefined) return null
  return (
    <DropdownMenuItem
      onSelect={() => dispatch(optionChanged({ algorithm: algorithm.id, key: option, value: id }))}
    >
      <Flag aria-hidden />
      {m.canvas_menuStartHere()}
    </DropdownMenuItem>
  )
}
