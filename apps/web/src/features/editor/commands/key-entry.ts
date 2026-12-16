import { keyEditStarted, type KeyedId } from '@/store/editor'
import { paneToggled, selectPaneOpen } from '@/store/preferences'

import type { CommandContext } from './types'

// Asks for a key typed into the inspector (a heap item's, a B-tree's new
// one): the pane opens if it was closed, and the field takes the cursor.
// On phones Build opens the inspector's sheet for it.
export function askForKey({ dispatch, getState }: CommandContext, id: KeyedId) {
  if (!selectPaneOpen(getState())) dispatch(paneToggled())
  dispatch(keyEditStarted(id))
}
