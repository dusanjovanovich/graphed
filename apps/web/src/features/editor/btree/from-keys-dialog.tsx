import { btreeFromKeys, MAX_KEYS, parseKeys } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { btreeLoaded, selectBtree } from '@/store/btree'

import { FromListDialog } from '../from-list-dialog'

// A new B-tree from typed keys, inserted in order into an empty tree of
// this tree's order. It replaces the current tree, undoably. Opened by
// From keys (K).
export function BtreeFromKeysDialog() {
  const { order } = useAppSelector(selectBtree)
  return (
    <FromListDialog
      texts={{
        title: m.btreeFromKeys_title(),
        description: m.btreeFromKeys_description(),
        label: m.treeFromKeys_label(),
        placeholder: '10 20 5 6 12 30 7 17',
        cancel: m.treeFromKeys_cancel(),
        submit: m.treeFromKeys_build(),
      }}
      parse={parseKeys}
      invalid={() => m.treeFromKeys_invalid({ max: MAX_KEYS })}
      load={(keys) => btreeLoaded(btreeFromKeys(keys, order))}
    />
  )
}
