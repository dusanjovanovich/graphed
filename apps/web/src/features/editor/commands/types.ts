import type { LucideIcon } from 'lucide-react'

import type { Hotkey } from '@graphed/hooks'
import type { CanvasController, Point } from '@graphed/viz'
import type { StructureKind, View } from '@/routing'
import type { AppDispatch, RootState } from '@/store'

// Where a command is asked to run: the view the URL shows (or null) and
// the structure on screen.
export interface Where {
  view: View | null
  structure: StructureKind
}

export interface CommandContext extends Where {
  dispatch: AppDispatch
  getState: () => RootState
  canvas: CanvasController
  // where the user pointed, in graph coordinates (a double-click, the
  // context menu); commands otherwise act on the selection or the view
  at?: Point | undefined
}

// One registry for everything the editor can do. The command bar, keyboard
// shortcuts and the inspector all go through it.
export interface Command {
  id: string
  // a message function, so the label follows the current language
  label: () => string
  icon: LucideIcon
  shortcuts?: readonly Hotkey[]
  // a structure's own command works only while that structure shows (its
  // keys may mean something else on another one)
  structure?: StructureKind | undefined
  isEnabled?(state: RootState, where: Where): boolean
  // for toggles (connect mode, directed)
  isActive?(state: RootState): boolean
  run(ctx: CommandContext): void
}

export const isEnabled = (command: Command, state: RootState, where: Where) =>
  (command.structure === undefined || command.structure === where.structure) &&
  (command.isEnabled?.(state, where) ?? true)

// editing only happens in the Build view
export const building = (_state: RootState, { view }: Where) => view === 'build'
// a canvas is on screen (Build or Run)
export const onCanvas = (_state: RootState, { view }: Where) => view === 'build' || view === 'run'
