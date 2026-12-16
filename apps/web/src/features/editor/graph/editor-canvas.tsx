import { useId } from 'react'

import { Text } from '@graphed/ui'
import { GraphCanvas, PreviewLine } from '@graphed/viz'
import { edgeLabel, usePhoneViewport } from '@/features/canvas'
import { useAppDispatch, useAppSelector } from '@/store'
import { selectGraph } from '@/store/document'
import {
  selectConnectSource,
  selectIsConnecting,
  selectSelection,
  selectWeightEditing,
  weightEditEnded,
} from '@/store/editor'
import { m } from '@/paraglide/messages.js'

import { EditorContextMenu } from './context-menu'
import { RenameField } from './rename-field'
import { useEditorGestures } from './use-editor-gestures'
import { WeightField } from './weight-field'

// The canvas in the Build view: the shared renderer plus editing gestures,
// the new-edge preview, the rename and weight fields and an empty-state
// hint.
export function EditorCanvas() {
  const graph = useAppSelector(selectGraph)
  const selection = useAppSelector(selectSelection)
  const connecting = useAppSelector(selectIsConnecting)
  const connectFrom = useAppSelector(selectConnectSource)
  const weightEditing = useAppSelector(selectWeightEditing)
  const dispatch = useAppDispatch()
  const { handlers, previewRef, renaming, setRenaming, menu } = useEditorGestures()
  const helpId = useId()

  const viewport = usePhoneViewport()
  return (
    <GraphCanvas
      graph={graph}
      viewport={viewport}
      label={m.canvas_label()}
      nodeLabel={(label, degree) => m.canvas_node({ label, degree })}
      edgeLabel={edgeLabel}
      describedBy={helpId}
      selection={selection}
      highlight={connectFrom}
      handlers={handlers}
      showHandles={!connecting}
      className={connecting ? '[&_[data-node-id]]:cursor-crosshair' : undefined}
      viewportChildren={<PreviewLine ref={previewRef} />}
    >
      <p id={helpId} className="sr-only">
        {m.canvas_help()}
      </p>
      {graph.nodes.length === 0 && (
        <Text
          as="p"
          tone="muted"
          className="pointer-events-none absolute inset-x-0 top-1/2 text-center"
        >
          {m.canvas_empty()}
        </Text>
      )}
      <EditorContextMenu menu={menu.menu} onClose={menu.close} onRename={setRenaming} />
      {renaming && <RenameField key={renaming} id={renaming} onDone={() => setRenaming(null)} />}
      {weightEditing && (
        <WeightField
          key={weightEditing}
          id={weightEditing}
          onDone={() => dispatch(weightEditEnded())}
        />
      )}
    </GraphCanvas>
  )
}
