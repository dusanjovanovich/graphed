import type { SegmentTree } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { segmentTreeLoaded } from '@/store/segment-tree'

import { pickResult } from '../pick-result'
import { ResultButton } from '../result-button'

const pick = pickResult<SegmentTree>('tree', 'segment-tree')

// On the last step of an update: make its values the ones in Build (one
// undo brings the old ones back), and go build on them. A build or a
// query changes nothing: nothing to use.
export function UseValuesButton({ result }: { result: unknown }) {
  return (
    <ResultButton
      result={result}
      pick={pick}
      load={segmentTreeLoaded}
      kind="segment-tree"
      label={m.run_useTheseValues()}
    />
  )
}
