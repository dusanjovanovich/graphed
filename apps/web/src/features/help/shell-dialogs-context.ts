import { createContext, use } from 'react'

import type { Hotkey } from '@graphed/hooks'

export type ShellDialog = 'palette' | 'shortcuts'

export interface ShellDialogs {
  open: (dialog: ShellDialog) => void
  // starts loading a dialog's code, e.g. when the pointer rests on its button
  warm: (dialog: ShellDialog) => void
}

// the keys that open them: bound by the provider, listed by the sheet
export const shellDialogKeys: Record<ShellDialog, readonly Hotkey[]> = {
  palette: [{ key: 'k', mod: true }, { key: '/' }],
  shortcuts: [{ key: '?' }],
}

export const ShellDialogsContext = createContext<ShellDialogs>({ open: () => {}, warm: () => {} })

// Opens the command palette or the shortcuts sheet from anywhere in the
// shell (a button, the inspector's link).
export const useShellDialogs = () => use(ShellDialogsContext)
