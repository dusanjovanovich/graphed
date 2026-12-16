import type { KeyboardEvent } from 'react'

import type { CanvasHandlers } from '@graphed/viz'
import { useAppDispatch } from '@/store'
import { selectionCleared, selectionSet, selectionToggled, type SelectedId } from '@/store/editor'

// What a click, or Enter or Space, on a node does in an editor canvas:
// selects it (with `toggle`, a shift- or ⌘-click adds it to the selection
// instead). A click on the background clears the selection. `select` is
// also for the array strip.
export function useSelectHandlers(
  isId: (id: string) => id is SelectedId,
  { toggle = false }: { toggle?: boolean } = {},
) {
  const dispatch = useAppDispatch()
  const select = (id: string, add = false) => {
    if (!isId(id)) return
    dispatch(add && toggle ? selectionToggled(id) : selectionSet([id]))
  }
  const handlers: CanvasHandlers = {
    onNodePointerDown: (id, event) =>
      event.button === 0 && select(id, event.shiftKey || event.metaKey || event.ctrlKey),
    onNodeKeyDown(id, event: KeyboardEvent) {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      select(id, event.shiftKey)
    },
    onBackgroundClick: () => dispatch(selectionCleared()),
  }
  return { select, handlers }
}
