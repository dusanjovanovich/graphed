import { Wand2 } from 'lucide-react'

import { m } from '@/paraglide/messages.js'

import type { BuildParts } from '../build-parts'
import { CommandBarItem, CommandMenu } from '../command-bar/command-items'
import { commands } from '../commands'
import { ConnectBanner } from './connect-banner'
import { EditorCanvas } from './editor-canvas'
import { ImportDialog } from './import/import-dialog'
import { GraphSummary } from './inspector/graph-summary'
import { SelectionDetails } from './inspector/selection-details'
import { PresetsMenu } from './presets-menu'

// The graph's Build parts. Its command bar: edit, then the graph as a
// whole. Direction and weights are the graph's properties, so they're set
// in the inspector (and with D and W).
export const graphBuild: BuildParts = {
  title: m.inspector_title,
  groups: () => [
    {
      id: 'edit',
      items: (
        <>
          <CommandBarItem command={commands.addNode} showLabel />
          <CommandBarItem command={commands.connect} showLabel />
          <CommandBarItem command={commands.delete} />
        </>
      ),
    },
    {
      id: 'graph',
      items: (
        <>
          <PresetsMenu />
          <CommandBarItem command={commands.import} showLabel="wide" />
          <CommandBarItem command={commands.random} showLabel="wide" />
          <CommandMenu
            icon={Wand2}
            label={m.commands_tidy()}
            items={[
              commands.tidyCircle,
              commands.tidyGrid,
              commands.tidyLayered,
              commands.tidyTree,
              null,
              commands.releasePins,
            ]}
          />
        </>
      ),
    },
  ],
  Banner: ConnectBanner,
  Canvas: EditorCanvas,
  Summary: GraphSummary,
  Selection: SelectionDetails,
  Dialogs: ImportDialog,
  // the graph's commands are with every Build's (commands/index.ts)
  commands: [],
}
