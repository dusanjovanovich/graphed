import {
  Circle,
  Grid3x3,
  Layers,
  LocateFixed,
  Network,
  PanelRight,
  Pin,
  ZoomIn,
  ZoomOut,
  type LucideIcon,
} from 'lucide-react'

import { createGraphView } from '@graphed/engine'
import { tidy, type TidyKind } from '@graphed/viz'
import { layoutOrder } from '@/features/canvas'
import { selectGraph } from '@/store/document'
import { paneToggled, selectPaneOpen } from '@/store/preferences'
import { m } from '@/paraglide/messages.js'

import { building, onCanvas, type Command } from './types'

function tidyCommand(kind: TidyKind, label: () => string, icon: LucideIcon): Command {
  return {
    id: `tidy-${kind}`,
    // a tree's layout is its own
    structure: 'graph',
    label,
    icon,
    isEnabled: building,
    run({ getState, canvas }) {
      const targets = tidy(kind, layoutOrder(createGraphView(selectGraph(getState()))))
      canvas.layout.animateTo(targets, () => canvas.fit(false, { glide: true }))
    },
  }
}

// Commands that arrange or move the view; the graph itself doesn't change.
export const viewCommands = {
  tidyCircle: tidyCommand('circle', m.commands_tidyCircle, Circle),
  tidyGrid: tidyCommand('grid', m.commands_tidyGrid, Grid3x3),
  tidyLayered: tidyCommand('layered', m.commands_tidyLayered, Layers),
  tidyTree: tidyCommand('tree', m.commands_tidyTree, Network),

  releasePins: {
    id: 'release-pins',
    // pins are the graph layout's
    structure: 'graph',
    label: m.commands_releasePins,
    icon: Pin,
    isEnabled: building,
    run: ({ canvas }) => canvas.layout.unpinAll(),
  },

  fit: {
    id: 'fit',
    isEnabled: onCanvas,
    label: m.commands_fit,
    icon: LocateFixed,
    shortcuts: [{ key: 'f' }],
    run: ({ canvas }) => canvas.fit(true, { glide: true }),
  },

  togglePane: {
    id: 'toggle-pane',
    isEnabled: onCanvas,
    isActive: selectPaneOpen,
    label: m.pane_toggle,
    icon: PanelRight,
    shortcuts: [{ key: '\\' }],
    run: ({ dispatch }) => dispatch(paneToggled()),
  },

  zoomIn: {
    id: 'zoom-in',
    isEnabled: onCanvas,
    label: m.commands_zoomIn,
    icon: ZoomIn,
    shortcuts: [{ key: '=' }, { key: '+' }],
    run: ({ canvas }) => canvas.zoomBy(1.25),
  },

  zoomOut: {
    id: 'zoom-out',
    isEnabled: onCanvas,
    label: m.commands_zoomOut,
    icon: ZoomOut,
    shortcuts: [{ key: '-' }],
    run: ({ canvas }) => canvas.zoomBy(0.8),
  },
} satisfies Record<string, Command>
