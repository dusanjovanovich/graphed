import { useId } from 'react'

import { isHeapItemId } from '@graphed/engine'
import { ArrayStrip, GraphCanvas } from '@graphed/viz'
import {
  CanvasWithStrip,
  heapCellLabel,
  heapItems,
  heapNodeLabel,
  heapToViz,
  usePhoneViewport,
} from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { selectHeapView } from '@/store/heap'
import { selectionSet, selectSelection } from '@/store/editor'

import { CanvasEmpty } from '../canvas-parts'
import { useSelectHandlers } from '../use-select-handlers'
import { useRunCommand } from '../use-commands'
import { heapCommands } from './commands'

// The canvas in the Build view for a heap: its tree, drawn from the array
// and laid out top-down, and the array under it. A click on a node or a
// cell selects that item; a double-click edits its key.
export function HeapEditorCanvas() {
  const view = useAppSelector(selectHeapView)
  const selection = useAppSelector(selectSelection)
  const dispatch = useAppDispatch()
  const helpId = useId()
  const run = useRunCommand()

  const { select, handlers: selecting } = useSelectHandlers(isHeapItemId)
  // Edit key on that item (its field may need the pane opened)
  const edit = (id: string) => {
    if (!isHeapItemId(id)) return
    dispatch(selectionSet([id]))
    run(heapCommands.editHeapKey)
  }
  const handlers = {
    ...selecting,
    onNodeDoubleClick: edit,
  }

  const viewport = usePhoneViewport()
  return (
    <CanvasWithStrip
      canvas={
        <GraphCanvas
          graph={heapToViz(view)}
          viewport={viewport}
          layout="tree"
          label={m.heapCanvas_label()}
          nodeLabel={heapNodeLabel}
          describedBy={helpId}
          selection={selection}
          handlers={handlers}
        >
          <p id={helpId} className="sr-only">
            {m.heapCanvas_help()}
          </p>
          {view.items().length === 0 && <CanvasEmpty>{m.heapCanvas_empty()}</CanvasEmpty>}
        </GraphCanvas>
      }
      strip={
        <ArrayStrip
          items={heapItems(view)}
          size={view.size}
          selection={selection}
          label={m.heapCanvas_array()}
          cellLabel={heapCellLabel}
          onSelect={select}
          onActivate={edit}
          className="border-t border-border-subtle bg-surface-1 p-2"
        />
      }
    />
  )
}
