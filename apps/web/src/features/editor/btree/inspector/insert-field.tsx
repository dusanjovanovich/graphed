import { useState } from 'react'

import { BTREE_LIMITS, fitsBtreeKey } from '@graphed/engine'
import { useCommitKeys, useKeptState, useMediaQuery } from '@graphed/hooks'
import { Field, Input } from '@graphed/ui'
import { parseIntWithin } from '@/lib/parse-int'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { keyInserted, selectBtreeView } from '@/store/btree'
import { keyEditEnded, NEW_KEY, selectKeyEditing } from '@/store/editor'
import { focusOn } from '@/lib/focus'

// a whole number within the key range, or undefined
const parseKey = (text: string) => parseIntWithin(text, fitsBtreeKey)

// A key to insert, typed: Enter inserts it and empties the field for the
// next one, so keys go in one after another and each split shows. Insert
// key (N) puts the cursor here. On phones the field is in a sheet over the
// canvas, so Enter also leaves it, and the sheet closes on the tree.
export function InsertField() {
  const dispatch = useAppDispatch()
  const view = useAppSelector(selectBtreeView)
  const asked = useAppSelector(selectKeyEditing) === NEW_KEY
  const phone = !useMediaQuery('(min-width: 48rem)', true)
  // kept across a remount, so a language switch doesn't empty it
  const [text, setText] = useKeptState('b-tree-insert-draft', '')
  const [field, setField] = useState<HTMLInputElement | null>(null)
  const full = view.allKeys().length >= BTREE_LIMITS.keys
  const parsed = parseKey(text)
  const there = parsed !== undefined && view.allKeys().includes(parsed)
  // when full, the summary says so above; the field is disabled
  const error = full
    ? null
    : text.trim() === ''
      ? null
      : parsed === undefined
        ? m.treeInspector_keyInvalid()
        : there
          ? m.btreeInspector_keyThere()
          : null
  const onKeyDown = useCommitKeys({
    onCommit() {
      if (full || parsed === undefined || there) return
      dispatch(keyInserted(parsed))
      setText('')
      if (phone) field?.blur()
    },
    onCancel: () => setText(''),
  })
  return (
    <Field label={m.btreeInspector_insert()} error={error}>
      {(control) => (
        <Input
          {...control}
          className="font-mono"
          inputMode="numeric"
          value={text}
          disabled={full}
          // Insert key (N) puts the cursor here to type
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
