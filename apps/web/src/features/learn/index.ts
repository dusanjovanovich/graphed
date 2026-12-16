// The Learn route (the theory notes), loaded on first use.
import { preloadAlgorithm } from '@/features/note'
import { loadAlgorithmTexts } from '@/i18n/algorithm-texts'
import { algorithmRoute, paths, type StructureKind } from '@/routing'

import { loadLearnParts } from './structures'

export { LearnView as Component } from './learn-view'
// starts loading a structure's Learn parts and texts, for warming before a visit
export const warmParts = (kind: StructureKind) =>
  Promise.all([loadAlgorithmTexts(kind), loadLearnParts(kind)])
// the note and its code arrive with the page, so it doesn't grow under the
// reader (a slow load shows the shell's loading bar meanwhile)
export const loader = algorithmRoute(paths.learn, preloadAlgorithm, {
  wait: true,
  ready: warmParts,
})
// the structure's C++ page, a route module of its own (its code comes in
// a chunk per structure)
export const loadCppPage = () => import('./cpp-route')
