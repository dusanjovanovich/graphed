import { useState } from 'react'

import { isTrieWord, TRIE_LIMITS } from '@graphed/engine'
import { useCommitKeys, useKeptState, useMediaQuery } from '@graphed/hooks'
import { Field, Input } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { selectTrie, wordAdded } from '@/store/trie'
import { keyEditEnded, NEW_KEY, selectKeyEditing } from '@/store/editor'
import { focusOn } from '@/lib/focus'

// A word to add, typed: Enter adds it and empties the field for the next
// one. Add word (N) puts the cursor here. On phones the field is in a
// sheet over the canvas, so Enter also leaves it, and the sheet closes on
// the trie.
export function AddWordField() {
  const dispatch = useAppDispatch()
  const trie = useAppSelector(selectTrie)
  const asked = useAppSelector(selectKeyEditing) === NEW_KEY
  const phone = !useMediaQuery('(min-width: 48rem)', true)
  // kept across a remount, so a language switch doesn't empty it
  const [text, setText] = useKeptState('trie-add-word-draft', '')
  const [field, setField] = useState<HTMLInputElement | null>(null)
  const word = text.trim().toLowerCase()
  const full = trie.words.length >= TRIE_LIMITS.words
  const there = trie.words.includes(word)
  // when full, the summary says so above; the field is disabled
  const error = full
    ? null
    : word === ''
      ? null
      : !isTrieWord(word)
        ? m.trieInspector_wordInvalid()
        : there
          ? m.trieInspector_wordThere()
          : null
  const onKeyDown = useCommitKeys({
    onCommit() {
      if (full || !isTrieWord(word) || there) return
      dispatch(wordAdded(word))
      setText('')
      if (phone) field?.blur()
    },
    onCancel: () => setText(''),
  })
  return (
    <Field label={m.trieInspector_add()} error={error}>
      {(control) => (
        <Input
          {...control}
          className="font-mono"
          autoCapitalize="none"
          value={text}
          disabled={full}
          // Add word (N) puts the cursor here to type
          ref={(input) => {
            setField(input)
            if (asked) focusOn(input, { reveal: true })
          }}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => asked && dispatch(keyEditEnded())}
          onKeyDown={onKeyDown}
        />
      )}
    </Field>
  )
}
