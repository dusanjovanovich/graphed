import { createTreeView, treePresets } from '@graphed/engine'
import { treeToViz } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { treeLoaded } from '@/store/tree'

import type { BuildParts } from '../build-parts'
import { PresetsMenu } from '../presets-menu'
import { CommandBarItem } from '../command-bar/command-items'
import { treeCommands as commands } from './commands'
import { FromKeysDialog } from './from-keys-dialog'
import { TreeSelection } from './inspector/tree-selection'
import { TreeSummary } from './inspector/tree-summary'
import { TreeEditorCanvas } from './tree-canvas'

// The tree's Build parts. Its command bar: edit (a root, a child on either
// side, the key, delete), balance (the colour, a rotation either way), then
// the tree as a whole.
export const treeBuild: BuildParts = {
  title: m.treeInspector_title,
  groups: () => [
    {
      id: 'edit',
      items: (
        <>
          <CommandBarItem command={commands.plantRoot} showLabel="wide" />
          <CommandBarItem command={commands.addLeft} showLabel />
          <CommandBarItem command={commands.addRight} showLabel />
          <CommandBarItem command={commands.editKey} />
          <CommandBarItem command={commands.deleteSubtree} />
        </>
      ),
    },
    {
      id: 'balance',
      items: (
        <>
          <CommandBarItem command={commands.cycleColor} />
          <CommandBarItem command={commands.rotateLeft} showLabel="wide" />
          <CommandBarItem command={commands.rotateRight} showLabel="wide" />
        </>
      ),
    },
    {
      id: 'tree',
      items: (
        <>
          <PresetsMenu
            presets={treePresets}
            load={treeLoaded}
            toViz={(structure) => treeToViz(createTreeView(structure))}
            layout="tree"
          />
          <CommandBarItem command={commands.fromKeys} showLabel="wide" />
          <CommandBarItem command={commands.randomTree} showLabel="wide" />
        </>
      ),
    },
  ],
  // nothing at the end of the bar: a tree has no modes
  Banner: () => null,
  Canvas: TreeEditorCanvas,
  Summary: TreeSummary,
  Selection: TreeSelection,
  Dialogs: FromKeysDialog,
  commands: Object.values(commands),
}
