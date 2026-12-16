import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectHeapView } from '@/store/heap'

import type { FieldProps } from '../run-parts'
import { TextOption } from '../text-option'

// How many times to take the root out: a whole number from 1 to the heap's
// size, which is what the algorithm takes.
export function CountField(props: FieldProps) {
  const size = Math.max(1, useAppSelector(selectHeapView).size)
  const parse = (text: string) => {
    const count = /^\s*[1-9]\d*\s*$/.test(text) ? Number(text) : undefined
    return count !== undefined && count <= size ? count : undefined
  }
  return (
    <TextOption
      {...props}
      parse={parse}
      show={(value) =>
        typeof value === 'number' || typeof value === 'string' ? String(value) : ''
      }
      invalid={m.heapRun_countInvalid({ max: size })}
      width="w-14"
      inputMode="numeric"
    />
  )
}
