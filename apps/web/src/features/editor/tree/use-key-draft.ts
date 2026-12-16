import { useState } from 'react'

import { fitsKey, type TreeNodeId } from '@graphed/engine'
import { useAppDispatch, useAppSelector } from '@/store'
import { keySet, selectTreeView } from '@/store/tree'
import { parseIntWithin } from '@/lib/parse-int'
import { m } from '@/paraglide/messages.js'

// a whole number within the key range, or undefined
const parseKey = (text: string) => parseIntWithin(text, fitsKey)

// The editable key of a tree node: a draft, its validation error, and
// commit and reset. Used by the inspector field and the on-canvas field.
export function useKeyDraft(id: TreeNodeId) {
  const dispatch = useAppDispatch()
  const view = useAppSelector(selectTreeView)
  const key = view.has(id) ? view.key(id) : undefined
  const current = key === undefined ? '' : String(key)
  const [value, setValue] = useState(current)
  const parsed = parseKey(value)
  const error = value === current || parsed !== undefined ? null : m.treeInspector_keyInvalid()

  return {
    value,
    setValue,
    error,
    current,
    // saves a valid change; anything else goes back to the current key
    commit: () => {
      if (parsed !== undefined && parsed !== key) dispatch(keySet({ id, key: parsed }))
      else setValue(current)
    },
    reset: () => setValue(current),
  }
}
