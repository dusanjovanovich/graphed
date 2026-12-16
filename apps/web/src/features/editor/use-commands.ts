import { useMemo } from 'react'

import { useHotkeys } from '@graphed/hooks'

import { useCanvas, type Point } from '@graphed/viz'
import { useActiveStructure, useCurrentView } from '@/routing'
import { useAppDispatch, useAppSelector, useAppStore } from '@/store'
import { selectSingleKeys } from '@/store/preferences'

import { commandsFor } from './all-commands'
import { isEnabled, type Command, type CommandContext, type Where } from './commands'

// where commands run now: the view the URL shows, on its structure
export function useWhere(): Where {
  const view = useCurrentView()
  const structure = useActiveStructure()
  return useMemo(() => ({ view, structure }), [view, structure])
}

function useCommandContext(): CommandContext {
  const dispatch = useAppDispatch()
  const store = useAppStore()
  const canvas = useCanvas()
  const where = useWhere()
  return { ...where, dispatch, getState: () => store.getState(), canvas }
}

// Runs a command if it's enabled right now; `at` is where the user pointed
// (the context menu).
export function useRunCommand() {
  const ctx = useCommandContext()
  return (command: Command, at?: Point) => {
    if (isEnabled(command, ctx.getState(), ctx)) command.run({ ...ctx, at })
  }
}

// Enabled/active flags for rendering a command.
export function useCommandState(command: Command) {
  const where = useWhere()
  const enabled = useAppSelector((s) => isEnabled(command, s, where))
  const active = useAppSelector((s) => command.isActive?.(s) ?? false)
  return { enabled, active }
}

// One keydown listener for every command shortcut. Ignored while typing.
// A disabled command doesn't claim its keys, so another view can use them.
export function useShortcuts() {
  const ctx = useCommandContext()
  const run = useRunCommand()
  const characterKeys = useAppSelector(selectSingleKeys)
  useHotkeys(
    commandsFor(ctx.structure),
    (command) => (isEnabled(command, ctx.getState(), ctx) ? command.shortcuts : undefined),
    (command) => run(command),
    { characterKeys },
  )
}
