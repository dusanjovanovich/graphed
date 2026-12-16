import { Dices, Pencil } from 'lucide-react'

import { randomHuffman } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { huffmanLoaded } from '@/store/huffman'
import { NEW_KEY, randomSeedAdvanced, selectRandomSeed } from '@/store/editor'

import { askForKey } from '../commands/key-entry'
import { building, type Command } from '../commands/types'

export const huffmanCommands = {
  // the cursor in the inspector's text field
  editText: {
    id: 'edit-text',
    structure: 'huffman',
    label: m.huffmanCommands_edit,
    icon: Pencil,
    shortcuts: [{ key: 'n' }, { key: 'F2' }],
    isEnabled: building,
    run: (ctx) => askForKey(ctx, NEW_KEY),
  },

  randomText: {
    id: 'random-text',
    structure: 'huffman',
    label: m.huffmanCommands_random,
    icon: Dices,
    shortcuts: [{ key: 'r' }],
    isEnabled: building,
    run({ dispatch, getState }) {
      dispatch(randomSeedAdvanced())
      dispatch(huffmanLoaded(randomHuffman(selectRandomSeed(getState()))))
    },
  },
} satisfies Record<string, Command>
