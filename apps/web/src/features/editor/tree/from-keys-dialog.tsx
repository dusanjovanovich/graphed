import { bstFromKeys, MAX_KEYS, parseKeys } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { treeLoaded } from '@/store/tree'

import { FromListDialog } from '../from-list-dialog'

// Builds a search tree from typed keys, inserted in order, replacing the
// current tree (undoably). Opened by From keys (K).
export function FromKeysDialog() {
  return (
    <FromListDialog
      texts={{
        title: m.treeFromKeys_title(),
        description: m.treeFromKeys_description(),
        label: m.treeFromKeys_label(),
        placeholder: '50 30 70 20 40',
        cancel: m.treeFromKeys_cancel(),
        submit: m.treeFromKeys_build(),
      }}
      parse={parseKeys}
      invalid={() => m.treeFromKeys_invalid({ max: MAX_KEYS })}
      load={(keys) => treeLoaded(bstFromKeys(keys))}
    />
  )
}
