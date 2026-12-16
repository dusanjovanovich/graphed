import type { LucideIcon } from 'lucide-react'

import {
  CommandButton,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  MenuButton,
} from '@graphed/ui'
import type { Point } from '@graphed/viz'

import { hotkeyLabel } from '@/i18n'

import { commands, type Command } from '../commands'
import { useCommandState, useRunCommand } from '../use-commands'

// A command as a toolbar button: label and shortcut in the tooltip,
// aria-pressed for toggles, disabled when the command can't run.
export function CommandBarItem({
  command,
  showLabel = false,
  className,
}: {
  command: Command
  showLabel?: boolean | 'wide' | undefined
  className?: string | undefined
}) {
  const run = useRunCommand()
  const { enabled, active } = useCommandState(command)
  const shortcut = command.shortcuts?.[0]
  return (
    <CommandButton
      icon={command.icon}
      label={command.label()}
      showLabel={showLabel}
      shortcut={shortcut && hotkeyLabel(shortcut)}
      disabled={!enabled}
      aria-pressed={command.isActive ? active : undefined}
      onClick={() => run(command)}
      className={className}
    />
  )
}

// A command as a menu item, with its shortcut. `label` replaces the
// command's own (the context menu says "Add node here"), `at` is the point
// it acts on.
export function CommandMenuItem({
  command,
  label,
  at,
}: {
  command: Command
  label?: string | undefined
  at?: Point | undefined
}) {
  const run = useRunCommand()
  const { enabled } = useCommandState(command)
  const shortcut = command.shortcuts?.[0]
  return (
    <DropdownMenuItem disabled={!enabled} onSelect={() => run(command, at)}>
      <command.icon aria-hidden />
      {label ?? command.label()}
      {shortcut && <DropdownMenuShortcut>{hotkeyLabel(shortcut)}</DropdownMenuShortcut>}
    </DropdownMenuItem>
  )
}

// A toolbar button that opens a menu of commands. `null` draws a separator.
export function CommandMenu({
  icon,
  label,
  items,
}: {
  icon: LucideIcon
  label: string
  items: readonly (Command | null)[]
}) {
  return (
    <MenuButton width="lg" trigger={<CommandButton icon={icon} label={label} showLabel menu />}>
      {items.map((command, i) =>
        command ? (
          <CommandMenuItem key={command.id} command={command} />
        ) : (
          // separators have no identity of their own
          // oxlint-disable-next-line react/no-array-index-key
          <DropdownMenuSeparator key={i} />
        ),
      )}
    </MenuButton>
  )
}

// The canvas's view: zoom out, zoom in, fit. Build and Run both show it.
export function ViewCommands() {
  return (
    <>
      <CommandBarItem command={commands.zoomOut} />
      <CommandBarItem command={commands.zoomIn} />
      <CommandBarItem command={commands.fit} />
    </>
  )
}

// Shows or hides the side pane (desktop; phones open it as a sheet), so a
// hidden pane can come back without knowing its key (\).
// `from`: the width the pane shows from (Run keeps its details under the
// canvas up to a wider screen, so the canvas keeps its width).
export function PaneToggle({ from = 'md' }: { from?: 'md' | 'lg' }) {
  return (
    <CommandBarItem
      command={commands.togglePane}
      className={from === 'lg' ? 'max-lg:hidden' : 'max-md:hidden'}
    />
  )
}
