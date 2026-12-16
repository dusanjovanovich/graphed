import type { UnknownAction } from '@reduxjs/toolkit'
import { Check } from 'lucide-react'
import { useNavigate } from 'react-router'

import { Button } from '@graphed/ui'
import { paths } from '@/routing'
import type { StructureKind } from '@/routing'
import { useAppDispatch } from '@/store'

// On the last step of a run that changed its structure: make the structure
// it ended with the one in Build (one undo brings the old one back), and go
// build on it. A run that changes nothing shows no button.
export function ResultButton<S>({
  result,
  pick,
  load,
  kind,
  label,
}: {
  result: unknown
  pick: (result: unknown) => S | undefined
  load: (structure: S) => UnknownAction
  kind: StructureKind
  label: string
}) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const structure = pick(result)
  if (!structure) return null
  return (
    <Button
      size="sm"
      variant="outline"
      className="pointer-events-auto shrink-0"
      onClick={() => {
        dispatch(load(structure))
        void navigate(paths.build(kind))
      }}
    >
      <Check aria-hidden />
      {label}
    </Button>
  )
}
