import { useState, type KeyboardEvent } from 'react'

import { isEdgeId, isElementId, isNodeId, type NodeId } from '@graphed/engine'
import { arrowDelta, usePointerDrag } from '@graphed/hooks'
import {
  nodeIdAtPoint,
  useCanvas,
  usePreviewLine,
  type CanvasController,
  type CanvasHandlers,
} from '@graphed/viz'
import { useCanvasMenu } from '@/features/canvas'
import { useAppDispatch, useAppStore, type AppDispatch } from '@/store'
import { edgeAdded, selectIsWeighted } from '@/store/document'
import {
  connectSourceSet,
  nodeActivated,
  selectionCleared,
  selectionSet,
  selectionToggled,
  selectIsConnecting,
  selectSelection,
  weightEditStarted,
} from '@/store/editor'

import { commands } from '../commands'
import { useRunCommand } from '../use-commands'

const NUDGE = 12

interface DragPayload {
  // a node body moves the node; the connector handle draws an edge
  kind: 'node' | 'handle'
  id: NodeId
  shift: boolean
}

// Dragging a node moves it (a click without movement activates it);
// dragging its handle draws a new edge to wherever the pointer lets go.
function useNodeDrag(dispatch: AppDispatch, canvas: CanvasController) {
  const preview = usePreviewLine()
  const drag = usePointerDrag<DragPayload>({
    onMove({ kind, id }, event) {
      const point = canvas.toGraphPoint(event.clientX, event.clientY)
      const from = canvas.layout.position(id)
      if (kind === 'node') canvas.layout.moveTo(id, point)
      else if (from) preview.show(from, point)
    },
    onEnd({ kind, id, shift }, event, moved) {
      preview.hide()
      if (kind === 'node' && !moved) dispatch(nodeActivated(id, shift))
      if (kind !== 'handle' || !moved) return
      const target = nodeIdAtPoint(event.clientX, event.clientY)
      if (isNodeId(target)) dispatch(edgeAdded({ source: id, target }))
    },
    // a drag the browser took away (a scroll, a system swipe) draws no edge
    onCancel: () => preview.hide(),
  })
  return { drag, previewRef: preview.ref }
}

// Enter/Space activate, F2 renames, Alt with an arrow key nudges (a plain
// arrow walks to the next node, in the canvas itself).
function nodeKeyDown(
  event: KeyboardEvent,
  id: NodeId,
  {
    dispatch,
    canvas,
    rename,
  }: { dispatch: AppDispatch; canvas: CanvasController; rename: (id: NodeId) => void },
) {
  const delta = event.altKey ? arrowDelta(event.key, NUDGE) : null
  const p = canvas.layout.position(id)
  if (event.key === 'Enter' || event.key === ' ') dispatch(nodeActivated(id, event.shiftKey))
  else if (event.key === 'F2') rename(id)
  else if (delta && p) canvas.layout.moveTo(id, { x: p.x + delta.dx, y: p.y + delta.dy })
  else return
  event.preventDefault()
}

// Pointer and keyboard interaction for the editable canvas. Returns the
// canvas handlers, a ref for the live "new edge" preview line, and the
// node being renamed.
export function useEditorGestures() {
  const dispatch = useAppDispatch()
  const store = useAppStore()
  const canvas = useCanvas()
  const run = useRunCommand()
  const [renaming, setRenaming] = useState<NodeId | null>(null)
  const { drag, previewRef } = useNodeDrag(dispatch, canvas)

  // a context menu acts on what it was opened on, as in a file manager:
  // a node or edge outside the selection becomes the selection
  const menu = useCanvasMenu((target) => {
    if (target.kind === 'background') return
    if (isElementId(target.id) && !selectSelection(store.getState()).includes(target.id))
      dispatch(selectionSet([target.id]))
  })
  const connecting = () => selectIsConnecting(store.getState())
  // the canvas speaks plain strings; narrow them back to engine ids
  const handlers: CanvasHandlers = {
    onNodePointerDown: (id, event) =>
      isNodeId(id) && drag.start(event, { kind: 'node', id, shift: event.shiftKey }),
    onHandlePointerDown: (id, event) =>
      isNodeId(id) && drag.start(event, { kind: 'handle', id, shift: event.shiftKey }),
    onEdgePointerDown(id, event) {
      if (!isEdgeId(id) || event.button !== 0 || connecting()) return
      dispatch(event.shiftKey ? selectionToggled(id) : selectionSet([id]))
    },
    onEdgeDoubleClick(id) {
      if (!isEdgeId(id) || !selectIsWeighted(store.getState())) return
      dispatch(selectionSet([id]))
      dispatch(weightEditStarted(id))
    },
    onNodeDoubleClick: (id) => isNodeId(id) && setRenaming(id),
    onNodeKeyDown: (id, event) =>
      isNodeId(id) && nodeKeyDown(event, id, { dispatch, canvas, rename: setRenaming }),
    onBackgroundClick() {
      if (drag.consumeClick()) return
      dispatch(connecting() ? connectSourceSet(null) : selectionCleared())
    },
    // through the command's own check, like the bar and the keys
    onBackgroundDoubleClick: (point) => run(commands.addNode, point),
    onContextMenu: menu.open,
  }

  return { handlers, previewRef, renaming, setRenaming, menu }
}
