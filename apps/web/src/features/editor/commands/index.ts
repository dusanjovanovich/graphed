import { fileCommands } from './file-commands'
import { graphCommands } from './graph-commands'
import { selectionCommands } from './selection-commands'
import type { Command } from './types'
import { viewCommands } from './view-commands'

export { isEnabled, type Command, type CommandContext, type Where } from './types'

// The editor's commands that every structure's Build has (the graph's are
// here too: it's the first structure), by name, for the command bar, the
// context menu and the inspector. Another structure's own commands come
// with its Build parts (`commands`); commandsFor lists both.
export const commands = {
  ...selectionCommands,
  ...graphCommands,
  ...fileCommands,
  ...viewCommands,
}

export const coreCommands: readonly Command[] = Object.values(commands)
