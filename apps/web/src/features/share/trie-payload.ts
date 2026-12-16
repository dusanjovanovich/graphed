import { trieSchema, type Trie } from '@graphed/engine'

import { isString } from './checks'

// A trie in a link: its words. No positions: the tree layout decides them.
export interface TrieData {
  w: string[]
}

const isTrieData = (data: unknown): data is TrieData =>
  typeof data === 'object' &&
  data !== null &&
  'w' in data &&
  Array.isArray(data.w) &&
  data.w.every(isString)

export const encodeTrie = (trie: Trie): TrieData => ({ w: [...trie.words] })

// Checks the shape, then the words (letters a–z, sorted and distinct, not
// too many). null when either fails.
export function decodeTrie(data: unknown): Trie | null {
  if (!isTrieData(data)) return null
  const trie = trieSchema.safeParse({ kind: 'trie', words: data.w })
  return trie.success ? trie.data : null
}
