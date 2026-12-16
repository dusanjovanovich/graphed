import { isHuffmanLeafId } from '@graphed/engine'
import { huffmanCounts, huffmanNodeLabel, huffmanToViz } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { selectHuffmanView } from '@/store/huffman'

import type { BuildParts } from '../build-parts'
import { treeEditorCanvas } from '../tree-editor-canvas'
import { CommandBarItem } from '../command-bar/command-items'
import { huffmanCommands as commands } from './commands'
import { HuffmanSelection } from './inspector/huffman-selection'
import { HuffmanSummary } from './inspector/huffman-summary'
import { HuffmanPresetsMenu } from './presets-menu'

// Huffman's Build parts: the document is a text, edited in the inspector;
// the command bar edits it, loads a preset or a random one.
export const huffmanBuild: BuildParts = {
  title: m.structures_huffman,
  groups: () => [
    {
      id: 'edit',
      items: <CommandBarItem command={commands.editText} showLabel />,
    },
    {
      id: 'text',
      items: (
        <>
          <HuffmanPresetsMenu />
          <CommandBarItem command={commands.randomText} showLabel="wide" />
        </>
      ),
    },
  ],
  // nothing at the end of the bar: any text can be coded
  Banner: () => null,
  // one leaf per letter of the text, rarest first, with its count; Run
  // builds the tree
  Canvas: treeEditorCanvas({
    selectView: selectHuffmanView,
    toViz: huffmanToViz,
    nodeLabel: huffmanNodeLabel,
    badges: huffmanCounts,
    isEmpty: (view) => view.text === '',
    selectable: isHuffmanLeafId,
    texts: {
      label: m.huffmanCanvas_label,
      help: m.huffmanCanvas_help,
      empty: m.huffmanCanvas_empty,
    },
  }),
  Summary: HuffmanSummary,
  Selection: HuffmanSelection,
  Dialogs: () => null,
  commands: Object.values(commands),
  keysInInspector: true,
}
