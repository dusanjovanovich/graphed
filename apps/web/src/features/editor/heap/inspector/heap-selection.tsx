import { useState } from 'react'
import { Trash2 } from 'lucide-react'

import { fitsHeapKey, isHeapItemId, type HeapItemId } from '@graphed/engine'
import { useCommitKeys } from '@graphed/hooks'
import { Button, Field, Input, PropertyList, Stack, Text } from '@graphed/ui'
import { parseIntWithin } from '@/lib/parse-int'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { heapKeySet, selectHeapView } from '@/store/heap'
import { keyEditEnded, selectKeyEditing, selectSelection } from '@/store/editor'
import { focusOn } from '@/lib/focus'

import { heapCommands as commands } from '../commands'
import { useRunCommand } from '../../use-commands'

// a whole number within the key range, or undefined
const parseKey = (text: string) => parseIntWithin(text, fitsHeapKey)

function ItemDetails({ id }: { id: HeapItemId }) {
  const view = useAppSelector(selectHeapView)
  const editing = useAppSelector(selectKeyEditing) === id
  const dispatch = useAppDispatch()
  const run = useRunCommand()
  const current = String(view.key(id))
  const [value, setValue] = useState(current)
  const parsed = parseKey(value)
  const commit = () => {
    if (parsed !== undefined && parsed !== view.key(id)) dispatch(heapKeySet({ id, key: parsed }))
    else setValue(current)
    if (editing) dispatch(keyEditEnded())
  }
  const onKeyDown = useCommitKeys({ onCommit: commit, onCancel: () => setValue(current) })
  const parent = view.parent(id)
  const children = view.children(id)
  return (
    <Stack gap="3">
      <Field
        label={m.treeInspector_key()}
        error={value === current || parsed !== undefined ? null : m.treeInspector_keyInvalid()}
      >
        {(control) => (
          <Input
            {...control}
            className="font-mono"
            value={value}
            // a new key (N) or F2 puts the cursor here to type
            ref={(field) => {
              if (editing) focusOn(field, { reveal: true })
            }}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(e) => setValue(e.target.value)}
            onBlur={commit}
            onKeyDown={onKeyDown}
          />
        )}
      </Field>
      <PropertyList
        items={[
          { term: m.heapInspector_index(), value: view.index(id) },
          {
            term: m.heapInspector_parent(),
            value: parent === null ? m.treeInspector_none() : String(view.key(parent)),
          },
          {
            term: m.heapInspector_childKeys(),
            value:
              children.length === 0
                ? m.treeInspector_none()
                : children.map((child) => view.key(child)).join(', '),
          },
        ]}
      />
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => run(commands.removeItem)}
      >
        <Trash2 aria-hidden />
        {m.heapCommands_remove()}
      </Button>
    </Stack>
  )
}

// The selected item, or how to pick one.
export function HeapSelection() {
  const selection = useAppSelector(selectSelection)
  const view = useAppSelector(selectHeapView)
  const editing = useAppSelector(selectKeyEditing)
  const [only] = selection
  if (selection.length !== 1 || !isHeapItemId(only) || !view.has(only)) {
    return (
      <Text as="p" tone="muted">
        {m.heapInspector_nothingSelected()}
      </Text>
    )
  }
  // remount when the key changes elsewhere, or when F2 asks for the field
  return <ItemDetails key={`${only}:${view.key(only)}:${editing === only}`} id={only} />
}
