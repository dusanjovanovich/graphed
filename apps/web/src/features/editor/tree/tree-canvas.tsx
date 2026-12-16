import { useId } from 'react'

import { isTreeNodeId, TREE_LIMITS, type Side, type TreeNodeId } from '@graphed/engine'
import { ChildSlot, GraphCanvas, type CanvasHandlers } from '@graphed/viz'
import { treeNodeLabel, treeToViz, usePhoneViewport } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { selectTreeView } from '@/store/tree'
import { keyEditEnded, keyEditStarted, selectKeyEditing, selectSelection } from '@/store/editor'

import { treeCommands as commands } from './commands'
import { CanvasEmpty } from '../canvas-parts'
import { useSelectHandlers } from '../use-select-handlers'
import { useRunCommand } from '../use-commands'
import { KeyField } from './key-field'

// The canvas in the Build view for a tree: laid out top-down by slots, a
// click selects a node, its empty slots add a child, a double-click or F2
// edits its key in place.
export function TreeEditorCanvas() {
  const view = useAppSelector(selectTreeView)
  const selection = useAppSelector(selectSelection)
  const keyEditing = useAppSelector(selectKeyEditing)
  const dispatch = useAppDispatch()
  const run = useRunCommand()
  const helpId = useId()
  const [only, ...rest] = selection
  const selected = rest.length === 0 && isTreeNodeId(only) && view.has(only) ? only : undefined

  const { handlers: selecting } = useSelectHandlers(isTreeNodeId)
  const handlers: CanvasHandlers = {
    ...selecting,
    onNodeDoubleClick: (id) => isTreeNodeId(id) && dispatch(keyEditStarted(id)),
  }
  const slot = (parent: TreeNodeId, side: Side) =>
    view.size < TREE_LIMITS.nodes &&
    view.child(parent, side) === null && (
      <ChildSlot
        key={side}
        parent={parent}
        side={side}
        label={(side === 'left' ? m.treeCanvas_slotLeft : m.treeCanvas_slotRight)({
          key: String(view.key(parent)),
        })}
        onActivate={() => run(side === 'left' ? commands.addLeft : commands.addRight)}
      />
    )

  const viewport = usePhoneViewport()
  return (
    <GraphCanvas
      graph={treeToViz(view)}
      viewport={viewport}
      layout="tree"
      label={m.treeCanvas_label()}
      nodeLabel={treeNodeLabel}
      describedBy={helpId}
      selection={selection}
      handlers={handlers}
      viewportChildren={selected && [slot(selected, 'left'), slot(selected, 'right')]}
    >
      <p id={helpId} className="sr-only">
        {m.treeCanvas_help()}
      </p>
      {view.size === 0 && <CanvasEmpty>{m.treeCanvas_empty()}</CanvasEmpty>}
      {keyEditing && isTreeNodeId(keyEditing) && (
        <KeyField key={keyEditing} id={keyEditing} onDone={() => dispatch(keyEditEnded())} />
      )}
    </GraphCanvas>
  )
}
