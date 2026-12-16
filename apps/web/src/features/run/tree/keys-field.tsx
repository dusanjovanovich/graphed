import { MAX_KEYS, parseKeys } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'

import type { FieldProps } from '../run-parts'
import { TextOption } from '../text-option'

// The keys a search-tree algorithm runs, typed as `5 3 8`.
export function KeysField(props: FieldProps) {
  return (
    <TextOption
      {...props}
      parse={parseKeys}
      invalid={m.treeFromKeys_invalid({ max: MAX_KEYS })}
      width="w-40"
    />
  )
}
