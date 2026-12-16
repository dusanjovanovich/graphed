import { createTrieView } from '@graphed/engine'
import { trieNodeLabel, trieToViz } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { selectTrie } from '@/store/trie'

import type { RunParts } from '../run-parts'
import { treeRunCanvas } from '../tree-run-canvas'
import { UseTrieButton } from './use-trie-button'
import { PrefixField, WordsField } from './words-field'

// The trie's Run parts. An empty trie can't be searched: Build or an
// example is the way out. Word ends are ringed, so the key names them.
export const trieRun: RunParts = {
  texts: {
    openBuild: m.run_openBuildTrie,
    example: m.run_useExampleTrie,
    blocked: m.state_blockedTrie,
  },
  Canvas: treeRunCanvas({
    kind: 'trie',
    select: selectTrie,
    toViz: (structure) => trieToViz(createTrieView(structure)),
    nodeLabel: trieNodeLabel,
    label: m.trieCanvas_label,
  }),
  widgets: { words: WordsField, prefix: PrefixField },
  fixes: {},
  ResultAction: UseTrieButton,
  tones: () => ['word'],
}
