import type { RootState } from '@/store'
import type { StructureKind } from '@/routing'

import { coreCommands, isEnabled, type Command, type Where } from './commands'

// Each structure's own commands, once its Build parts have loaded (they
// come with its Build view, which loads before it shows): the parts'
// loader registers them here.
const own = new Map<StructureKind, readonly Command[]>()

export function registerStructureCommands(kind: StructureKind, commands: readonly Command[]) {
  own.set(kind, commands)
}

// The commands of a structure's Build: every Build's, then the structure's
// own. For the shortcut listener, the palette and the shortcuts sheet.
export function commandsFor(kind: StructureKind): readonly Command[] {
  const commands = own.get(kind) ?? []
  return commands.length === 0 ? coreCommands : [...coreCommands, ...commands]
}

// the ids of the commands that can run now, in a view of a structure (a
// selector: compare with shallowEqual, since it builds a new array)
export const selectEnabledCommandIds = (state: RootState, where: Where): string[] =>
  commandsFor(where.structure)
    .filter((command) => isEnabled(command, state, where))
    .map((command) => command.id)
