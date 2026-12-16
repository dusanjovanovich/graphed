import type { UfForest } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { unionFindLoaded } from '@/store/union-find'

import { pickResult } from '../pick-result'
import { ResultButton } from '../result-button'

const pick = pickResult<UfForest>('uf', 'union-find')

// On the last step: make the forest the run ended with the one in Build
// (one undo brings the old one back), and go build on it.
export function UseForestButton({ result }: { result: unknown }) {
  return (
    <ResultButton
      result={result}
      pick={pick}
      load={unionFindLoaded}
      kind="union-find"
      label={m.run_useThisForest()}
    />
  )
}
