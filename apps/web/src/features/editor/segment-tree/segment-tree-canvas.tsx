import { useId } from 'react'

import { isSegItemId, isSegNodeId, type SegItemId, type SegNodeId } from '@graphed/engine'
import { ArrayStrip, GraphCanvas } from '@graphed/viz'
import {
  CanvasWithStrip,
  segmentCellLabel,
  segmentItems,
  segmentNodeLabel,
  segmentRanges,
  segmentTreeToViz,
  usePhoneViewport,
} from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectSegmentTreeView } from '@/store/segment-tree'
import { selectSelection } from '@/store/editor'

import { useSelectHandlers } from '../use-select-handlers'
import { useRunCommand } from '../use-commands'
import { segmentTreeCommands } from './commands'

const isSegSelectable = (id: string): id is SegNodeId | SegItemId =>
  isSegNodeId(id) || isSegItemId(id)

// The canvas in the Build view for a segment tree: the tree, each node
// with its value and its range, over the array of values. A click selects
// a node or a value; a double-click on a value edits it.
export function SegmentTreeEditorCanvas() {
  const view = useAppSelector(selectSegmentTreeView)
  const selection = useAppSelector(selectSelection)
  const run = useRunCommand()
  const helpId = useId()

  const { select, handlers } = useSelectHandlers(isSegSelectable)

  const viewport = usePhoneViewport()
  return (
    <CanvasWithStrip
      canvas={
        <GraphCanvas
          graph={segmentTreeToViz(view)}
          viewport={viewport}
          layout="tree"
          label={m.segmentTreeCanvas_label()}
          nodeLabel={segmentNodeLabel}
          describedBy={helpId}
          selection={selection}
          badges={segmentRanges(view)}
          handlers={handlers}
        >
          <p id={helpId} className="sr-only">
            {m.segmentTreeCanvas_help()}
          </p>
        </GraphCanvas>
      }
      strip={
        <ArrayStrip
          items={segmentItems(view)}
          selection={selection}
          label={m.segmentTreeCanvas_array()}
          cellLabel={segmentCellLabel}
          onSelect={select}
          onActivate={(id) => {
            select(id)
            if (isSegItemId(id)) run(segmentTreeCommands.editValue)
          }}
          className="border-t border-border-subtle bg-surface-1 p-2"
        />
      }
    />
  )
}
