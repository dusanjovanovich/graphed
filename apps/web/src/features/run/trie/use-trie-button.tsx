import type { Trie } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { trieLoaded } from '@/store/trie'

import { pickResult } from '../pick-result'
import { ResultButton } from '../result-button'

const pick = pickResult<Trie>('trie', 'trie')

// On the last step of an insert: make the trie it ended with the one in
// Build (one undo brings the old one back), and go build on it. A search
// or a listing changes nothing: nothing to use.
export function UseTrieButton({ result }: { result: unknown }) {
  return (
    <ResultButton
      result={result}
      pick={pick}
      load={trieLoaded}
      kind="trie"
      label={m.run_useThisTrie()}
    />
  )
}
