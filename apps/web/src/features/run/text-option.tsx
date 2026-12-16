import { useId, useState } from 'react'

import { useCommitKeys } from '@graphed/hooks'
import { Input, Text } from '@graphed/ui'
import { useAppDispatch } from '@/store'
import { optionChanged } from '@/store/player'

import type { FieldProps } from './run-parts'

const sameValue = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

const asText = (value: unknown) =>
  Array.isArray(value) ? value.join(' ') : typeof value === 'string' ? value : ''

// A typed option, checked by `parse`: Enter or leaving the field runs it,
// and text that means the value already there changes nothing. Enter on
// text that doesn't parse keeps it and says why beside the field, and the
// run stays as it was; Escape or leaving the field brings the value back.
// `show` writes the current value the way it is typed (labels for ids).
export function TextOption({
  algorithm,
  name,
  label,
  value,
  parse,
  invalid,
  width,
  show = asText,
  inputMode,
}: FieldProps & {
  parse: (text: string) => unknown
  invalid: string
  width: string
  show?: ((value: unknown) => string) | undefined
  inputMode?: 'numeric' | undefined
}) {
  const dispatch = useAppDispatch()
  const reason = useId()
  const current = show(value)
  const [text, setText] = useState(current)
  // whether Enter was pressed on text that doesn't parse
  const [refused, setRefused] = useState(false)
  const parsed = parse(text)
  const bad = text !== current && parsed === undefined
  const restore = () => {
    setText(current)
    setRefused(false)
  }
  const commit = (leaving: boolean) => {
    if (parsed === undefined && !leaving) setRefused(text !== current)
    else if (parsed === undefined || sameValue(parsed, parse(current))) restore()
    else dispatch(optionChanged({ algorithm, key: name, value: text }))
  }
  const onKeyDown = useCommitKeys({ onCommit: () => commit(false), onCancel: restore })
  const says = refused && bad
  return (
    <label className="flex items-center gap-cluster">
      <Text as="span" size="caption" tone="muted">
        {label}
      </Text>
      <Input
        className={`h-7 font-mono ${width}`}
        autoCapitalize="none"
        inputMode={inputMode}
        value={text}
        aria-invalid={bad || undefined}
        aria-describedby={says ? reason : undefined}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => commit(true)}
        onKeyDown={onKeyDown}
      />
      {says && (
        <Text as="span" id={reason} size="caption" tone="danger" nowrap>
          {invalid}
        </Text>
      )}
    </label>
  )
}
