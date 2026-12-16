import { TRIE_LIMITS } from '@graphed/engine'
import { PropertyList } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectTrieView } from '@/store/trie'

import { LimitHint } from '../../inspector/limit-hint'
import { AddWordField } from './add-word-field'

// The trie as a whole: how many words and nodes, and the field for a word
// to add.
export function TrieSummary() {
  const view = useAppSelector(selectTrieView)
  return (
    <>
      <PropertyList
        items={[
          { term: m.trieInspector_words(), value: view.words().length },
          { term: m.trieInspector_nodes(), value: view.nodes().length },
        ]}
      />
      {view.words().length >= TRIE_LIMITS.words && (
        <LimitHint>{m.trieInspector_full({ max: TRIE_LIMITS.words })}</LimitHint>
      )}
      <AddWordField />
    </>
  )
}
