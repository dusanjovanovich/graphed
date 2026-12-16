import { CirclePlus, Pencil, Spline, SquareDashedMousePointer, Trash2, X } from 'lucide-react'

import { isEdgeId, isElementId, nextNodeId } from '@graphed/engine'
import type { Point } from '@graphed/viz'
import { placeNewNode } from '@/lib/placement'
import { elementsRemoved, nodeAdded, selectGraph, selectIsWeighted } from '@/store/document'
import {
  connectModeEntered,
  connectModeExited,
  selectionCleared,
  selectionSet,
  selectIsConnecting,
  selectSelectedNodes,
  selectSelection,
  weightEditStarted,
} from '@/store/editor'
import { m } from '@/paraglide/messages.js'

import { building, type Command, type CommandContext } from './types'

// Adds a node at a graph point and selects it.
function addNodeAt({ dispatch, getState, canvas }: CommandContext, point: Point) {
  const id = nextNodeId(selectGraph(getState()))
  canvas.placeHint(id, point)
  dispatch(nodeAdded({ id }))
  dispatch(selectionSet([id]))
}

// the one selected edge, if exactly one edge is selected
const selectedEdge = (selection: readonly string[]) => {
  const [only] = selection
  return selection.length === 1 && isEdgeId(only) ? only : undefined
}

// Commands that add elements, or act on the selected ones.
export const selectionCommands = {
  // at the point the user picked (a double-click, the context menu), or next
  // to the selected node, or in the middle of the view
  addNode: {
    id: 'add-node',
    structure: 'graph',
    label: m.commands_addNode,
    icon: CirclePlus,
    shortcuts: [{ key: 'n' }],
    isEnabled: building,
    run(ctx) {
      const state = ctx.getState()
      const anchor = selectSelectedNodes(state)
        .map((n) => ctx.canvas.layout.position(n))
        .find(Boolean)
      addNodeAt(
        ctx,
        ctx.at ?? placeNewNode(anchor, ctx.canvas.viewCenter(), selectGraph(state).nodes.length),
      )
    },
  },

  connect: {
    id: 'connect',
    structure: 'graph',
    label: m.commands_connect,
    icon: Spline,
    shortcuts: [{ key: 'e' }],
    isEnabled: building,
    isActive: selectIsConnecting,
    run({ dispatch, getState }) {
      const state = getState()
      if (selectIsConnecting(state)) dispatch(connectModeExited())
      else dispatch(connectModeEntered(selectSelectedNodes(state)[0] ?? null))
    },
  },

  delete: {
    id: 'delete',
    structure: 'graph',
    label: m.commands_delete,
    icon: Trash2,
    shortcuts: [{ key: 'Delete' }, { key: 'Backspace' }],
    isEnabled: (s, where) => building(s, where) && selectSelection(s).length > 0,
    run({ dispatch, getState }) {
      dispatch(elementsRemoved(selectSelection(getState()).filter(isElementId)))
    },
  },

  // F2 on a focused node renames it instead: the node's own handler takes
  // the key first
  editWeight: {
    id: 'edit-weight',
    structure: 'graph',
    label: m.commands_editWeight,
    icon: Pencil,
    shortcuts: [{ key: 'F2' }],
    isEnabled: (s, where) =>
      building(s, where) && selectIsWeighted(s) && selectedEdge(selectSelection(s)) !== undefined,
    run({ dispatch, getState }) {
      const edge = selectedEdge(selectSelection(getState()))
      if (edge) dispatch(weightEditStarted(edge))
    },
  },

  selectAll: {
    id: 'select-all',
    structure: 'graph',
    label: m.commands_selectAll,
    icon: SquareDashedMousePointer,
    shortcuts: [{ key: 'a', mod: true }],
    isEnabled: building,
    run: ({ dispatch, getState }) =>
      dispatch(selectionSet(selectGraph(getState()).nodes.map((n) => n.id))),
  },

  cancel: {
    id: 'cancel',
    label: m.commands_cancel,
    icon: X,
    shortcuts: [{ key: 'Escape' }],
    isEnabled: building,
    run({ dispatch, getState }) {
      if (selectIsConnecting(getState())) dispatch(connectModeExited())
      else dispatch(selectionCleared())
    },
  },
} satisfies Record<string, Command>
