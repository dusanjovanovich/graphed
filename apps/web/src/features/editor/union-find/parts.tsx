import { createUnionFindView, isUfElementId, unionFindPresets } from '@graphed/engine'
import { unionFindNodeLabel, unionFindRanks, unionFindToViz } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { selectUnionFindView, unionFindLoaded } from '@/store/union-find'

import type { BuildParts } from '../build-parts'
import { PresetsMenu } from '../presets-menu'
import { treeEditorCanvas } from '../tree-editor-canvas'
import { CommandBarItem } from '../command-bar/command-items'
import { unionFindCommands as commands } from './commands'
import { UnionFindSelection } from './inspector/union-find-selection'
import { UnionFindSummary } from './inspector/union-find-summary'

// Union-find's Build parts. Its command bar: add an element, remove the
// selected one, join the two selected elements' sets, then the forest as
// a whole (presets, random).
export const unionFindBuild: BuildParts = {
  title: m.structures_unionFind,
  groups: () => [
    {
      id: 'edit',
      items: (
        <>
          <CommandBarItem command={commands.addElement} showLabel />
          <CommandBarItem command={commands.joinSets} showLabel="wide" />
          <CommandBarItem command={commands.removeElement} />
        </>
      ),
    },
    {
      id: 'forest',
      items: (
        <>
          <PresetsMenu
            presets={unionFindPresets}
            load={unionFindLoaded}
            toViz={(structure) => unionFindToViz(createUnionFindView(structure))}
            layout="tree"
          />
          <CommandBarItem command={commands.randomForest} showLabel="wide" />
        </>
      ),
    },
  ],
  // nothing at the end of the bar: every forest the ops make keeps the rules
  Banner: () => null,
  // each set a tree, its root on top with its rank; a second element
  // selected with shift or ⌘ is the one to join (U)
  Canvas: treeEditorCanvas({
    selectView: selectUnionFindView,
    toViz: unionFindToViz,
    nodeLabel: unionFindNodeLabel,
    badges: unionFindRanks,
    isEmpty: (view) => view.elements().length === 0,
    selectable: isUfElementId,
    toggle: true,
    texts: {
      label: m.unionFindCanvas_label,
      help: m.unionFindCanvas_help,
      empty: m.unionFindCanvas_empty,
    },
  }),
  Summary: UnionFindSummary,
  Selection: UnionFindSelection,
  Dialogs: () => null,
  commands: Object.values(commands),
}
