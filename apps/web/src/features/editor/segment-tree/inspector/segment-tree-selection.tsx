import { useState } from 'react'
import { Trash2 } from 'lucide-react'

import {
  fitsSegValue,
  isSegItemId,
  isSegNodeId,
  segItemIndex,
  type SegItemId,
} from '@graphed/engine'
import { useCommitKeys } from '@graphed/hooks'
import { Button, Field, Input, PropertyList, Stack, Text } from '@graphed/ui'
import { parseIntWithin } from '@/lib/parse-int'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { segValueSet, selectSegmentTreeView } from '@/store/segment-tree'
import { keyEditEnded, selectKeyEditing, selectSelection } from '@/store/editor'
import { focusOn } from '@/lib/focus'

import { segmentTreeCommands as commands } from '../commands'
import { useRunCommand } from '../../use-commands'

// a whole number within ±999, or undefined
const parseValue = (text: string) => parseIntWithin(text, fitsSegValue)

function ValueDetails({ id }: { id: SegItemId }) {
  const view = useAppSelector(selectSegmentTreeView)
  const editing = useAppSelector(selectKeyEditing) === id
  const dispatch = useAppDispatch()
  const run = useRunCommand()
  const index = segItemIndex(id)
  const current = String(view.valueAt(index))
  const [value, setValue] = useState(current)
  const parsed = parseValue(value)
  const commit = () => {
    if (parsed !== undefined && parsed !== view.valueAt(index))
      dispatch(segValueSet({ index, value: parsed }))
    else setValue(current)
    if (editing) dispatch(keyEditEnded())
  }
  const onKeyDown = useCommitKeys({ onCommit: commit, onCancel: () => setValue(current) })
  return (
    <Stack gap="3">
      <Field
        label={m.segmentTreeInspector_value()}
        error={value === current || parsed !== undefined ? null : m.treeInspector_keyInvalid()}
      >
        {(control) => (
          <Input
            {...control}
            className="font-mono"
            value={value}
            // a new value (N) or F2 puts the cursor here to type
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
      <PropertyList items={[{ term: m.segmentTreeInspector_index(), value: index }]} />
      {view.size > 1 && (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => run(commands.removeValue)}
        >
          <Trash2 aria-hidden />
          {m.segmentTreeCommands_remove()}
        </Button>
      )}
    </Stack>
  )
}

// The selected value (edited here) or node, or how to pick one.
export function SegmentTreeSelection() {
  const selection = useAppSelector(selectSelection)
  const view = useAppSelector(selectSegmentTreeView)
  const editing = useAppSelector(selectKeyEditing)
  const [only] = selection
  if (selection.length === 1 && isSegItemId(only) && segItemIndex(only) < view.size)
    // remount when the value changes elsewhere, or when F2 asks for the field
    return (
      <ValueDetails
        key={`${only}:${view.valueAt(segItemIndex(only))}:${editing === only}`}
        id={only}
      />
    )
  if (selection.length === 1 && isSegNodeId(only) && view.has(only))
    return (
      <PropertyList
        items={[
          { term: m.segmentTreeInspector_range(), value: view.label(only) },
          { term: m.segmentTreeInspector_value(), value: view.value(only) },
        ]}
      />
    )
  return (
    <Text as="p" tone="muted">
      {m.segmentTreeInspector_nothingSelected()}
    </Text>
  )
}
