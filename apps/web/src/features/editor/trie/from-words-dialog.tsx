import { emptyTrie, MAX_WORDS, parseWords, setWords } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { trieLoaded } from '@/store/trie'

import { FromListDialog } from '../from-list-dialog'

// A new trie from typed words. It replaces the current trie, undoably.
// Opened by From words (K).
export function TrieFromWordsDialog() {
  return (
    <FromListDialog
      texts={{
        title: m.trieFromWords_title(),
        description: m.trieFromWords_description(),
        label: m.trieFromWords_label(),
        placeholder: m.trieFromWords_placeholder(),
        cancel: m.treeFromKeys_cancel(),
        submit: m.treeFromKeys_build(),
      }}
      parse={parseWords}
      invalid={() => m.trieFromWords_invalid({ max: MAX_WORDS })}
      load={(words) => trieLoaded(setWords(emptyTrie(), words))}
    />
  )
}
