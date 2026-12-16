import { parseSegRange, parseSegUpdate } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectSegmentTreeView } from '@/store/segment-tree'

import type { FieldProps } from '../run-parts'
import { TextOption } from '../text-option'

const pair = (value: unknown, joint: string) =>
  Array.isArray(value) && value.length === 2 ? `${value[0]}${joint}${value[1]}` : ''

// The range a query asks for, typed as `2-5` (indexes from 0).
export function RangeField(props: FieldProps) {
  const view = useAppSelector(selectSegmentTreeView)
  return (
    <TextOption
      {...props}
      parse={(text) => parseSegRange(view, text)}
      show={(value) => pair(value, '-')}
      invalid={m.segmentTreeRun_rangeInvalid({ last: view.size - 1 })}
      width="w-20"
    />
  )
}

// The index and new value an update takes, typed as `3=7`.
export function UpdateField(props: FieldProps) {
  const view = useAppSelector(selectSegmentTreeView)
  return (
    <TextOption
      {...props}
      parse={(text) => parseSegUpdate(view, text)}
      show={(value) => pair(value, '=')}
      invalid={m.segmentTreeRun_updateInvalid({ last: view.size - 1 })}
      width="w-20"
    />
  )
}
