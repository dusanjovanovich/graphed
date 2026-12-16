import { createHeapView, heapPresets } from '@graphed/engine'
import { heapToViz } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { heapLoaded } from '@/store/heap'

import type { BuildParts } from '../build-parts'
import { PresetsMenu } from '../presets-menu'
import { CommandBarItem } from '../command-bar/command-items'
import { heapCommands as commands } from './commands'
import { HeapFromKeysDialog } from './from-keys-dialog'
import { HeapEditorCanvas } from './heap-canvas'
import { HeapSelection } from './inspector/heap-selection'
import { HeapSummary } from './inspector/heap-summary'
import { HeapOrderBanner } from './order-banner'

// The heap's Build parts. Its command bar: edit the array (add a key,
// change one, remove one), then the heap as a whole (Heapify, presets,
// from keys, random). Min or max and the arity are set in the inspector.
export const heapBuild: BuildParts = {
  title: m.heapInspector_title,
  groups: () => [
    {
      id: 'edit',
      items: (
        <>
          <CommandBarItem command={commands.addKey} showLabel />
          <CommandBarItem command={commands.editHeapKey} />
          <CommandBarItem command={commands.removeItem} />
        </>
      ),
    },
    {
      id: 'heap',
      items: (
        <>
          <CommandBarItem command={commands.heapifyNow} showLabel="wide" />
          <PresetsMenu
            presets={heapPresets}
            load={heapLoaded}
            toViz={(structure) => heapToViz(createHeapView(structure))}
            layout="tree"
          />
          <CommandBarItem command={commands.heapFromKeys} showLabel="wide" />
          <CommandBarItem command={commands.randomHeap} showLabel="wide" />
        </>
      ),
    },
  ],
  // a heap out of order says so, with Heapify
  Banner: HeapOrderBanner,
  Canvas: HeapEditorCanvas,
  Summary: HeapSummary,
  Selection: HeapSelection,
  Dialogs: HeapFromKeysDialog,
  commands: Object.values(commands),
  keysInInspector: true,
}
