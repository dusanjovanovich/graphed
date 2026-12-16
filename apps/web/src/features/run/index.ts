// The Run route (the player), loaded on first use: the router's
// lazy() reads Component and loader from this module.
import { preloadAlgorithm } from '@/features/note'
import { loadAlgorithmTexts } from '@/i18n/algorithm-texts'
import { algorithmRoute, paths, type StructureKind } from '@/routing'

import { loadRunParts } from './structures'

export { RunView as Component } from './run-view'
// starts loading a structure's Run parts and texts, for warming before a visit
export const warmParts = (kind: StructureKind) =>
  Promise.all([loadAlgorithmTexts(kind), loadRunParts(kind)])
// the structure's texts and Run parts are waited for; the pane's Code and
// Learn tabs start loading with the view, without holding it up
export const loader = algorithmRoute(paths.run, preloadAlgorithm, {
  wait: false,
  ready: warmParts,
})
