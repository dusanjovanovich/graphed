import type { ComponentType, ReactNode } from 'react'

import type { Command } from './commands/types'

// What a structure brings to the Build view; the view itself, the history
// and view commands, the pane and the shortcuts are shared.
export interface BuildParts {
  // the inspector's title: the structure's name
  title: () => string
  // its command bar groups, before history and the view (a function, so
  // texts are read in the current language)
  groups: () => readonly { id: string; items: ReactNode }[]
  // shown at the end of the command bar (a mode's banner)
  Banner: ComponentType
  // the editable canvas
  Canvas: ComponentType
  // the inspector's sections: the structure as a whole, then the selection
  Summary: ComponentType
  Selection: ComponentType
  // dialogs the commands open (an import)
  Dialogs: ComponentType
  // its own commands, beside the ones every Build has: they load with
  // these parts, and the shortcuts, the palette and the shortcuts sheet
  // list them while its Build is the one shown
  commands: readonly Command[]
  // whether a key being typed is typed in the inspector (a heap's, a
  // B-tree's), so on phones its sheet opens for it; a tree types keys on
  // the canvas
  keysInInspector?: boolean | undefined
}
