import { createSegmentTreeView, segmentTreePresets } from '@graphed/engine'
import { segmentTreeToViz } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { segmentTreeLoaded } from '@/store/segment-tree'

import type { BuildParts } from '../build-parts'
import { PresetsMenu } from '../presets-menu'
import { CommandBarItem } from '../command-bar/command-items'
import { segmentTreeCommands as commands } from './commands'
import { SegmentTreeFromValuesDialog } from './from-values-dialog'
import { SegmentTreeSelection } from './inspector/segment-tree-selection'
import { SegmentTreeSummary } from './inspector/segment-tree-summary'
import { SegmentTreeEditorCanvas } from './segment-tree-canvas'

// The segment tree's Build parts. Its command bar: edit the array (add a
// value, change one, remove one), then the array as a whole (presets,
// from values, random). Sum, min or max is set in the inspector.
export const segmentTreeBuild: BuildParts = {
  title: m.structures_segmentTree,
  groups: () => [
    {
      id: 'edit',
      items: (
        <>
          <CommandBarItem command={commands.addValue} showLabel />
          <CommandBarItem command={commands.editValue} />
          <CommandBarItem command={commands.removeValue} />
        </>
      ),
    },
    {
      id: 'values',
      items: (
        <>
          <PresetsMenu
            presets={segmentTreePresets}
            load={segmentTreeLoaded}
            toViz={(structure) => segmentTreeToViz(createSegmentTreeView(structure))}
            layout="tree"
          />
          <CommandBarItem command={commands.segmentTreeFromValues} showLabel="wide" />
          <CommandBarItem command={commands.randomValues} showLabel="wide" />
        </>
      ),
    },
  ],
  // nothing at the end of the bar: the tree is always worked out
  Banner: () => null,
  Canvas: SegmentTreeEditorCanvas,
  Summary: SegmentTreeSummary,
  Selection: SegmentTreeSelection,
  Dialogs: SegmentTreeFromValuesDialog,
  commands: Object.values(commands),
  keysInInspector: true,
}
