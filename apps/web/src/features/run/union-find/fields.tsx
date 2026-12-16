import { MAX_UF_ITEMS, parsePairs, parseUfElements } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectUnionFindView } from '@/store/union-find'

import type { FieldProps } from '../run-parts'
import { TextOption } from '../text-option'

// The pairs a union run joins, typed by label as `A-B C-D`.
export function PairsField(props: FieldProps) {
  const view = useAppSelector(selectUnionFindView)
  const label = (id: unknown) => (typeof id === 'string' && view.has(id) ? view.label(id) : '?')
  const show = (value: unknown) =>
    Array.isArray(value)
      ? value
          .map((pair: unknown) =>
            Array.isArray(pair) ? `${label(pair[0])}-${label(pair[1])}` : '',
          )
          .join(' ')
      : ''
  return (
    <TextOption
      {...props}
      parse={(text) => parsePairs(view, text)}
      show={show}
      invalid={m.unionFindRun_pairsInvalid({ max: MAX_UF_ITEMS })}
      width="w-36"
    />
  )
}

// The elements a find run starts from, typed by label as `A D`.
export function ElementsField(props: FieldProps) {
  const view = useAppSelector(selectUnionFindView)
  const show = (value: unknown) =>
    Array.isArray(value)
      ? value
          .map((id: unknown) => (typeof id === 'string' && view.has(id) ? view.label(id) : '?'))
          .join(' ')
      : ''
  return (
    <TextOption
      {...props}
      parse={(text) => parseUfElements(view, text)}
      show={show}
      invalid={m.unionFindRun_elementsInvalid({ max: MAX_UF_ITEMS })}
      width="w-24"
    />
  )
}
