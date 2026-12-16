import type { BinaryTree } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { treeLoaded } from '@/store/tree'

import { pickResult } from '../pick-result'
import { ResultButton } from '../result-button'

const pick = pickResult<BinaryTree>('tree', 'tree')

// On the last step of an insert or a delete: make the tree it ended with
// the one in Build (one undo brings the old one back), and go build on it.
export function UseTreeButton({ result }: { result: unknown }) {
  return (
    <ResultButton
      result={result}
      pick={pick}
      load={treeLoaded}
      kind="tree"
      label={m.run_useThisTree()}
    />
  )
}
