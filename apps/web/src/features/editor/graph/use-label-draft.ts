import { useState } from 'react'

import type { NodeId } from '@graphed/engine'
import { useAppDispatch, useAppSelector } from '@/store'
import { nodeRelabeled, selectGraph, selectNodeLabel } from '@/store/document'

import { labelError } from './labels'

// The editable label of a node: a draft, its validation error, and commit
// and reset. Used by the inspector field and the on-canvas rename field.
export function useLabelDraft(id: NodeId) {
  const dispatch = useAppDispatch()
  const graph = useAppSelector(selectGraph)
  const current = useAppSelector((state) => selectNodeLabel(state, id))
  const [value, setValue] = useState(current)
  const error = value === current ? null : labelError(graph, id, value)

  return {
    value,
    setValue,
    current,
    error,
    // saves a valid change; anything else goes back to the current label
    commit: () => {
      if (!error && value.trim() !== current) dispatch(nodeRelabeled({ id, label: value }))
      else setValue(current)
    },
    reset: () => setValue(current),
  }
}
