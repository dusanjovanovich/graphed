import { useAlgorithm } from '@/routing'
import { useAppDispatch, useAppSelector } from '@/store'
import {
  playbackToggled,
  selectCurrentStep,
  selectIsPlaying,
  selectNamer,
  selectPosition,
  selectRun,
  selectStepDiff,
  selectStructureChanges,
  stepMoved,
  stepScrubbed,
  stepToEnd,
  stepToStart,
} from '@/store/player'

// The Run view's algorithm (from the URL) bound to the player's state:
// the run, the step on screen, what changed, and the controls.
export function usePlayer() {
  const algorithm = useAlgorithm()
  const id = algorithm.id
  const dispatch = useAppDispatch()
  const name = useAppSelector((s) => selectNamer(s, id))
  const run = useAppSelector((s) => selectRun(s, id))
  const step = useAppSelector((s) => selectCurrentStep(s, id))
  const diff = useAppSelector((s) => selectStepDiff(s, id))
  const changes = useAppSelector((s) => selectStructureChanges(s, id))
  const position = useAppSelector((s) => selectPosition(s, id))
  const playing = useAppSelector((s) => selectIsPlaying(s, id))

  return {
    algorithm,
    run,
    step,
    diff,
    // what the step added to or removed from the structure, if it changed it
    changes,
    position,
    playing,
    // an element's label, for messages and panels
    name,
    controls: {
      first: () => dispatch(stepToStart(id)),
      previous: () => dispatch(stepMoved(id, -1)),
      togglePlay: () => dispatch(playbackToggled(id)),
      next: () => dispatch(stepMoved(id, 1)),
      last: () => dispatch(stepToEnd(id)),
      scrub: (index: number) => dispatch(stepScrubbed(id, index)),
    },
  }
}
