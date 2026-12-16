import type { Btree } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { btreeLoaded } from '@/store/btree'

import { pickResult } from '../pick-result'
import { ResultButton } from '../result-button'

const pick = pickResult<Btree>('tree', 'btree')

// On the last step of an insert or a delete: make the tree it ended with
// the one in Build (one undo brings the old one back), and go build on
// it. A search changes nothing: nothing to use.
export function UseBtreeButton({ result }: { result: unknown }) {
  return (
    <ResultButton
      result={result}
      pick={pick}
      load={btreeLoaded}
      kind="btree"
      label={m.run_useThisTree()}
    />
  )
}
