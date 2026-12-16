import { useId, type ComponentType } from 'react'

import { GraphCanvas, type NodeLabelFn, type VizGraphData } from '@graphed/viz'
import { usePhoneViewport } from '@/features/canvas'
import { useAppSelector, type RootState } from '@/store'
import { selectSelection, type SelectedId } from '@/store/editor'

import { CanvasEmpty } from './canvas-parts'
import { useSelectHandlers } from './use-select-handlers'

// A tree-shaped structure's canvas in the Build view, for one edited
// through its inspector: laid out top-down, a click (or Enter) on a node
// selects it, with `toggle` a shift- or ⌘-click adds it. It says how to
// use it to screen readers, and what to do when it's empty. Each structure
// gives its view, how it's drawn and its texts.
export function treeEditorCanvas<V>(look: {
  selectView: (state: RootState) => V
  toViz: (view: V) => VizGraphData
  nodeLabel: NodeLabelFn
  badges?: ((view: V) => Readonly<Record<string, string | undefined>>) | undefined
  isEmpty: (view: V) => boolean
  selectable: (id: string) => id is SelectedId
  toggle?: boolean | undefined
  texts: { label: () => string; help: () => string; empty: () => string }
}): ComponentType {
  return function TreeEditorCanvas() {
    const view = useAppSelector(look.selectView)
    const selection = useAppSelector(selectSelection)
    const helpId = useId()
    const { handlers } = useSelectHandlers(look.selectable, { toggle: look.toggle ?? false })
    const viewport = usePhoneViewport()
    return (
      <GraphCanvas
        graph={look.toViz(view)}
        viewport={viewport}
        layout="tree"
        label={look.texts.label()}
        nodeLabel={look.nodeLabel}
        describedBy={helpId}
        selection={selection}
        badges={look.badges?.(view)}
        handlers={handlers}
      >
        <p id={helpId} className="sr-only">
          {look.texts.help()}
        </p>
        {look.isEmpty(view) && <CanvasEmpty>{look.texts.empty()}</CanvasEmpty>}
      </GraphCanvas>
    )
  }
}
