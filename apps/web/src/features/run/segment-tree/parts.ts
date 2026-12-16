import { m } from '@/paraglide/messages.js'

import type { RunParts } from '../run-parts'
import { RangeField, UpdateField } from './fields'
import { SegmentTreeRunCanvas } from './run-canvas'
import { UseValuesButton } from './use-values-button'

// The segment tree's Run parts. Any array of values is a segment tree, so
// nothing stops a run.
export const segmentTreeRun: RunParts = {
  texts: {
    openBuild: m.run_openBuildValues,
    example: m.run_useExampleValues,
    blocked: m.state_blockedValues,
  },
  Canvas: SegmentTreeRunCanvas,
  widgets: { range: RangeField, 'index-value': UpdateField },
  fixes: {},
  ResultAction: UseValuesButton,
}
