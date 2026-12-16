import { btreePresets, createBtreeView, isBtreeNodeId } from '@graphed/engine'
import { btreeNodeLabel, btreeToViz } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { btreeLoaded, selectBtreeView } from '@/store/btree'

import type { BuildParts } from '../build-parts'
import { PresetsMenu } from '../presets-menu'
import { treeEditorCanvas } from '../tree-editor-canvas'
import { CommandBarItem } from '../command-bar/command-items'
import { btreeCommands as commands } from './commands'
import { BtreeFromKeysDialog } from './from-keys-dialog'
import { BtreeSelection } from './inspector/btree-selection'
import { BtreeSummary } from './inspector/btree-summary'

// The B-tree's Build parts. Its command bar: insert a key, delete the
// selected node's keys, then the tree as a whole (presets, from keys,
// random). The order is set in the inspector.
export const btreeBuild: BuildParts = {
  title: m.btreeInspector_title,
  groups: () => [
    {
      id: 'edit',
      items: (
        <>
          <CommandBarItem command={commands.insertKey} showLabel />
          <CommandBarItem command={commands.deleteNodeKeys} />
        </>
      ),
    },
    {
      id: 'tree',
      items: (
        <>
          <PresetsMenu
            presets={btreePresets}
            load={btreeLoaded}
            toViz={(structure) => btreeToViz(createBtreeView(structure))}
            layout="tree"
          />
          <CommandBarItem command={commands.btreeFromKeys} showLabel="wide" />
          <CommandBarItem command={commands.randomBtree} showLabel="wide" />
        </>
      ),
    },
  ],
  // nothing at the end of the bar: a B-tree is always valid
  Banner: () => null,
  // each node a row of its keys; a selected node's keys can be deleted
  Canvas: treeEditorCanvas({
    selectView: selectBtreeView,
    toViz: btreeToViz,
    nodeLabel: btreeNodeLabel,
    isEmpty: (view) => view.root === null,
    selectable: isBtreeNodeId,
    texts: {
      label: m.btreeCanvas_label,
      help: m.btreeCanvas_help,
      empty: m.btreeCanvas_empty,
    },
  }),
  Summary: BtreeSummary,
  Selection: BtreeSelection,
  Dialogs: BtreeFromKeysDialog,
  commands: Object.values(commands),
  keysInInspector: true,
}
