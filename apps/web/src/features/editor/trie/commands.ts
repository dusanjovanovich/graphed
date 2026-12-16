import { Dices, ListOrdered, Plus, Trash2 } from 'lucide-react'

import { isTrieNodeId, randomTrie, triePrefixOf, TRIE_LIMITS } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { selectTrie, selectTrieView, trieLoaded, wordRemoved } from '@/store/trie'
import {
  importOpened,
  NEW_KEY,
  randomSeedAdvanced,
  selectRandomSeed,
  selectSelection,
} from '@/store/editor'
import type { RootState } from '@/store'

import { askForKey } from '../commands/key-entry'
import { building, type Command } from '../commands/types'

// the one selected node, if it ends a word: that word
function selectedWord(state: RootState) {
  const [only, ...rest] = selectSelection(state)
  const view = selectTrieView(state)
  return rest.length === 0 && isTrieNodeId(only) && view.has(only) && view.isWord(only)
    ? triePrefixOf(only)
    : undefined
}

export const trieCommands = {
  // the cursor in the inspector's field for a word to add
  addWord: {
    id: 'add-word',
    structure: 'trie',
    label: m.trieCommands_add,
    icon: Plus,
    shortcuts: [{ key: 'n' }],
    isEnabled: (s, where) => building(s, where) && selectTrie(s).words.length < TRIE_LIMITS.words,
    run: (ctx) => askForKey(ctx, NEW_KEY),
  },

  // the selected node's word out of the trie (its nodes go with it, if no
  // other word needs them)
  removeWord: {
    id: 'remove-word',
    structure: 'trie',
    label: m.trieCommands_remove,
    icon: Trash2,
    shortcuts: [{ key: 'Delete' }, { key: 'Backspace' }],
    isEnabled: (s, where) => building(s, where) && selectedWord(s) !== undefined,
    run({ dispatch, getState }) {
      const word = selectedWord(getState())
      if (word) dispatch(wordRemoved(word))
    },
  },

  trieFromWords: {
    id: 'trie-from-words',
    structure: 'trie',
    label: m.trieCommands_fromWords,
    icon: ListOrdered,
    shortcuts: [{ key: 'k' }],
    isEnabled: building,
    run: ({ dispatch }) => dispatch(importOpened()),
  },

  randomTrie: {
    id: 'random-trie',
    structure: 'trie',
    label: m.trieCommands_random,
    icon: Dices,
    shortcuts: [{ key: 'r' }],
    isEnabled: building,
    run({ dispatch, getState }) {
      dispatch(randomSeedAdvanced())
      dispatch(trieLoaded(randomTrie(selectRandomSeed(getState()))))
    },
  },
} satisfies Record<string, Command>
