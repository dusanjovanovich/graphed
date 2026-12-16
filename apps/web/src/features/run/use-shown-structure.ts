import { useAppSelector } from '@/store'
import type { RootState } from '@/store'
import { selectStructureAtStep } from '@/store/player'

import { isKindOf } from './pick-result'
import { usePlayer } from './use-player'

// The structure the player shows: as it is at the step on screen when the
// run records one of this kind, otherwise the one in Build.
export function useShownStructure<S extends { kind: string }>(
  kind: S['kind'],
  selectInput: (state: RootState) => S,
): S {
  const { algorithm } = usePlayer()
  const atStep = useAppSelector((s) => selectStructureAtStep(s, algorithm.id))
  const input = useAppSelector(selectInput)
  return isKindOf<S>(kind)(atStep) ? atStep : input
}
