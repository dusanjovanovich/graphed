import { useState } from 'react'

import { toHuffmanText } from '@graphed/engine'
import { useCommitKeys } from '@graphed/hooks'
import { Field, Input } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { selectHuffman, textSet } from '@/store/huffman'
import { keyEditEnded, NEW_KEY, selectKeyEditing } from '@/store/editor'
import { focusOn } from '@/lib/focus'

// The text to code, edited in place: Enter or leaving the field keeps it
// (lowercased, other characters dropped, cut at 60), Escape goes back.
// Edit text (N, F2) puts the cursor here.
function TextEditor({ current }: { current: string }) {
  const dispatch = useAppDispatch()
  const asked = useAppSelector(selectKeyEditing) === NEW_KEY
  const [value, setValue] = useState(current)
  const cleaned = toHuffmanText(value)
  const commit = () => {
    if (cleaned !== current) dispatch(textSet(cleaned))
    setValue(cleaned)
    if (asked) dispatch(keyEditEnded())
  }
  const onKeyDown = useCommitKeys({ onCommit: commit, onCancel: () => setValue(current) })
  return (
    <Field
      label={m.huffmanInspector_text()}
      description={cleaned === value ? null : m.huffmanInspector_cleaned()}
    >
      {(control) => (
        <Input
          {...control}
          className="font-mono"
          autoCapitalize="none"
          value={value}
          ref={(input) => {
            if (asked) focusOn(input, { reveal: true })
          }}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={onKeyDown}
        />
      )}
    </Field>
  )
}

export function TextField() {
  const { text } = useAppSelector(selectHuffman)
  // remount when the text changes elsewhere (a preset, an undo)
  return <TextEditor key={text} current={text} />
}
