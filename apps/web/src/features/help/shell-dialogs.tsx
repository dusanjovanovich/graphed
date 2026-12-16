import { useMemo, useState, type ReactNode } from 'react'

import { useHotkeys } from '@graphed/hooks'
import { quietLazy } from '@/lib/quiet-lazy'
import { useActiveStructure, type StructureKind } from '@/routing'
import { useAppSelector } from '@/store'
import { selectSingleKeys } from '@/store/preferences'

import {
  ShellDialogsContext,
  shellDialogKeys,
  type ShellDialog,
  type ShellDialogs,
} from './shell-dialogs-context'

const loaders = {
  palette: () => import('@/features/palette'),
  shortcuts: () => import('./shortcuts-sheet'),
}
// The palette lists algorithms, so it opens once their texts are there. A
// dialog whose code can't be loaded stays closed, and the shell stays up.
const CommandPalette = quietLazy(async () => {
  const palette = await loaders.palette()
  await palette.ready()
  return palette.CommandPalette
})
const ShortcutsSheet = quietLazy(async () => (await loaders.shortcuts()).ShortcutsSheet)

// The editor imports this feature (its buttons open the dialogs), so it is
// reached by a dynamic import here
const loadBuildCommands = async (structure: StructureKind) =>
  (await import('@/features/editor')).loadBuildCommands(structure)

const warm = (dialog: ShellDialog) => {
  loaders[dialog]().catch(() => {
    // a failed preload is retried when the dialog opens
  })
}

const keys = (['palette', 'shortcuts'] as const).map((dialog) => ({
  dialog,
  keys: shellDialogKeys[dialog],
}))

// The shell's two dialogs and their keys (⌘K or /, and ?). Their code loads
// on first use; once loaded they stay mounted, so closing animates.
export function ShellDialogsProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<ShellDialog | null>(null)
  const [used, setUsed] = useState<readonly ShellDialog[]>([])
  const structure = useActiveStructure()
  // ⌘K stays; / and ? go with the other one-character keys
  const characterKeys = useAppSelector(selectSingleKeys)
  // both dialogs list the structure's commands, so they wait for its parts
  const dialogs = useMemo<ShellDialogs>(
    () => ({
      open: (dialog) => {
        loadBuildCommands(structure).then(
          () => {
            setUsed((before) => (before.includes(dialog) ? before : [...before, dialog]))
            setCurrent(dialog)
          },
          () => {
            // the commands couldn't be loaded: the next press tries again
          },
        )
      },
      warm: (dialog) => {
        warm(dialog)
        loadBuildCommands(structure).catch(() => {
          // a failed preload is retried when the dialog opens
        })
      },
    }),
    [structure],
  )
  useHotkeys(
    keys,
    (item) => item.keys,
    (item) => dialogs.open(item.dialog),
    { characterKeys },
  )
  const onOpenChange = (dialog: ShellDialog) => (next: boolean) => setCurrent(next ? dialog : null)
  return (
    <ShellDialogsContext value={dialogs}>
      {children}
      {used.includes('palette') && (
        <CommandPalette open={current === 'palette'} onOpenChange={onOpenChange('palette')} />
      )}
      {used.includes('shortcuts') && (
        <ShortcutsSheet open={current === 'shortcuts'} onOpenChange={onOpenChange('shortcuts')} />
      )}
    </ShellDialogsContext>
  )
}
