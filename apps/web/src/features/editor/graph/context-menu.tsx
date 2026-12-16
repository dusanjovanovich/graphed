import { PencilLine, Spline } from 'lucide-react'

import { isEdgeId, isNodeId, type NodeId } from '@graphed/engine'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  PointMenu,
} from '@graphed/ui'
import { useCanvas } from '@graphed/viz'
import { PinItem, type CanvasMenu } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'

import { CommandMenuItem } from '../command-bar/command-items'
import { commands } from '../commands'
import { useRunCommand } from '../use-commands'

// The Build canvas's context menu. Its target is already selected (see
// useEditorGestures), so the menu runs the same commands as the command
// bar on it.
export function EditorContextMenu({
  menu,
  onClose,
  onRename,
}: {
  menu: CanvasMenu | null
  onClose: () => void
  onRename: (id: NodeId) => void
}) {
  return (
    <PointMenu at={menu?.at ?? null} onClose={onClose} label={m.canvas_menu()}>
      {menu && <Items menu={menu} onRename={onRename} />}
    </PointMenu>
  )
}

function Items({
  menu: { target, at },
  onRename,
}: {
  menu: CanvasMenu
  onRename: (id: NodeId) => void
}) {
  if (target.kind === 'background') return <BackgroundItems at={at} />
  if (target.kind === 'node')
    return isNodeId(target.id) ? <NodeItems id={target.id} onRename={onRename} /> : null
  return isEdgeId(target.id) ? (
    <>
      <CommandMenuItem command={commands.editWeight} />
      <DropdownMenuSeparator />
      <CommandMenuItem command={commands.delete} />
    </>
  ) : null
}

function NodeItems({ id, onRename }: { id: NodeId; onRename: (id: NodeId) => void }) {
  const run = useRunCommand()
  return (
    <>
      <DropdownMenuItem onSelect={() => onRename(id)}>
        <PencilLine aria-hidden />
        {m.canvas_menuRename()}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => run(commands.connect)}>
        <Spline aria-hidden />
        {m.canvas_menuConnect()}
      </DropdownMenuItem>
      <PinItem id={id} />
      <DropdownMenuSeparator />
      <CommandMenuItem command={commands.delete} />
    </>
  )
}

function BackgroundItems({ at }: { at: { x: number; y: number } }) {
  const canvas = useCanvas()
  return (
    <>
      <CommandMenuItem
        command={commands.addNode}
        label={m.canvas_menuAddHere()}
        at={canvas.toGraphPoint(at.x, at.y)}
      />
      <CommandMenuItem command={commands.import} />
      <CommandMenuItem command={commands.random} />
      <DropdownMenuSeparator />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>{m.commands_tidy()}</DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <CommandMenuItem command={commands.tidyCircle} />
          <CommandMenuItem command={commands.tidyGrid} />
          <CommandMenuItem command={commands.tidyLayered} />
          <CommandMenuItem command={commands.tidyTree} />
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <CommandMenuItem command={commands.fit} />
      <CommandMenuItem command={commands.selectAll} />
    </>
  )
}
