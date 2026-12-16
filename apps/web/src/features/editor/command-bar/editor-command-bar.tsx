import { Fragment, type ReactNode } from 'react'

import { CommandBar, CommandGroup, CommandSeparator } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'

import type { BuildParts } from '../build-parts'
import { commands } from '../commands'
import { CommandBarItem, ViewCommands } from './command-items'

// The Build command bar, left to right: the structure's own groups, then
// history and the view.
export function EditorCommandBar({
  parts,
  trailing,
}: {
  parts: BuildParts
  trailing?: ReactNode | undefined
}) {
  const groups = [
    ...parts.groups(),
    {
      id: 'history',
      items: (
        <>
          <CommandBarItem command={commands.undo} />
          <CommandBarItem command={commands.redo} />
        </>
      ),
    },
    { id: 'view', items: <ViewCommands /> },
  ]
  return (
    <CommandBar label={m.commands_label()} end={trailing}>
      {groups.map((group, i) => (
        <Fragment key={group.id}>
          {i > 0 && <CommandSeparator />}
          <CommandGroup>{group.items}</CommandGroup>
        </Fragment>
      ))}
      <parts.Banner />
    </CommandBar>
  )
}
