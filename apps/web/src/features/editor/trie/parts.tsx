import { createTrieView, isTrieNodeId, triePresets } from '@graphed/engine'
import { trieNodeLabel, trieToViz } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { selectTrieView, trieLoaded } from '@/store/trie'

import type { BuildParts } from '../build-parts'
import { PresetsMenu } from '../presets-menu'
import { treeEditorCanvas } from '../tree-editor-canvas'
import { CommandBarItem } from '../command-bar/command-items'
import { trieCommands as commands } from './commands'
import { TrieFromWordsDialog } from './from-words-dialog'
import { TrieSelection } from './inspector/trie-selection'
import { TrieSummary } from './inspector/trie-summary'

// The trie's Build parts. Its command bar: add a word, remove the selected
// one, then the trie as a whole (presets, from words, random).
export const trieBuild: BuildParts = {
  title: m.trieInspector_title,
  groups: () => [
    {
      id: 'edit',
      items: (
        <>
          <CommandBarItem command={commands.addWord} showLabel />
          <CommandBarItem command={commands.removeWord} />
        </>
      ),
    },
    {
      id: 'trie',
      items: (
        <>
          <PresetsMenu
            presets={triePresets}
            load={trieLoaded}
            toViz={(structure) => trieToViz(createTrieView(structure))}
            layout="tree"
          />
          <CommandBarItem command={commands.trieFromWords} showLabel="wide" />
          <CommandBarItem command={commands.randomTrie} showLabel="wide" />
        </>
      ),
    },
  ],
  // nothing at the end of the bar: any list of words is a trie
  Banner: () => null,
  // a node per prefix, ringed where a word ends
  Canvas: treeEditorCanvas({
    selectView: selectTrieView,
    toViz: trieToViz,
    nodeLabel: trieNodeLabel,
    isEmpty: (view) => view.words().length === 0,
    selectable: isTrieNodeId,
    texts: {
      label: m.trieCanvas_label,
      help: m.trieCanvas_help,
      empty: m.trieCanvas_empty,
    },
  }),
  Summary: TrieSummary,
  Selection: TrieSelection,
  Dialogs: TrieFromWordsDialog,
  commands: Object.values(commands),
  keysInInspector: true,
}
