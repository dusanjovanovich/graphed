import type { RootState } from '../index'

// What a share link records of a run: the stored options and the step
// (the raw index; a viewer without detailed steps sees the one before).
// Apart from selectors.ts, which loads the algorithm registry, so the
// initial JS (the top bar's Share menu) can import it.
export const selectSharedRun = (state: RootState, algorithm: string) => ({
  algorithm,
  options: state.player.options[algorithm] ?? {},
  step: state.player.algorithm === algorithm ? state.player.index : 0,
})
