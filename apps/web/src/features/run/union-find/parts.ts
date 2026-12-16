import { m } from '@/paraglide/messages.js'

import type { RunParts } from '../run-parts'
import { ElementsField, PairsField } from './fields'
import { UnionFindRunCanvas } from './run-canvas'
import { UseForestButton } from './use-forest-button'

// Union-find's Run parts. A forest too small to join needs Build or an
// example.
export const unionFindRun: RunParts = {
  texts: {
    openBuild: m.run_openBuildForest,
    example: m.run_useExampleForest,
    blocked: m.state_blockedForest,
  },
  Canvas: UnionFindRunCanvas,
  widgets: { pairs: PairsField, elements: ElementsField },
  fixes: {},
  ResultAction: UseForestButton,
}
