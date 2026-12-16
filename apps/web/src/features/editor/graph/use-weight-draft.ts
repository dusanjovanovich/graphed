import { useState } from 'react'

import { parseWeight, type EdgeId } from '@graphed/engine'
import { useAppDispatch, useAppSelector } from '@/store'
import { edgeWeightSet, selectEdgeWeight } from '@/store/document'
import { m } from '@/paraglide/messages.js'

// The editable weight of an edge: a draft, its validation error, and commit
// and reset. Used by the inspector field and the on-canvas weight field.
export function useWeightDraft(id: EdgeId) {
  const dispatch = useAppDispatch()
  const weight = useAppSelector((state) => selectEdgeWeight(state, id))
  const current = weight === undefined ? '' : String(weight)
  const [value, setValue] = useState(current)
  const parsed = parseWeight(value)
  const error = value === current || parsed !== undefined ? null : m.inspector_weightInvalid()

  return {
    value,
    setValue,
    error,
    // saves a valid change; anything else goes back to the current weight
    commit: () => {
      if (parsed !== undefined && parsed !== weight) dispatch(edgeWeightSet({ id, weight: parsed }))
      else setValue(current)
    },
    reset: () => setValue(current),
  }
}
