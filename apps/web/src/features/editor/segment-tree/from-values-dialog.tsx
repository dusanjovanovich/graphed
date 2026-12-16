import { parseKeys, SEG_LIMITS, segmentTreeOf } from '@graphed/engine'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { segmentTreeLoaded, selectSegmentTree } from '@/store/segment-tree'

import { FromListDialog } from '../from-list-dialog'

// typed values, 1 to 16 of them
const parseValues = (text: string) => {
  const values = parseKeys(text)
  return values && values.length <= SEG_LIMITS.values ? values : undefined
}

// A new array from typed values, keeping what the nodes hold. It replaces
// the current one, undoably. Opened by From values (K).
export function SegmentTreeFromValuesDialog() {
  const { aggregate } = useAppSelector(selectSegmentTree)
  return (
    <FromListDialog
      texts={{
        title: m.segmentTreeFromValues_title(),
        description: m.segmentTreeFromValues_description(),
        label: m.segmentTreeFromValues_label(),
        placeholder: '5 8 6 3 2 7',
        cancel: m.treeFromKeys_cancel(),
        submit: m.treeFromKeys_build(),
      }}
      parse={parseValues}
      invalid={() => m.segmentTreeFromValues_invalid({ max: SEG_LIMITS.values })}
      load={(values) => segmentTreeLoaded(segmentTreeOf(values, aggregate))}
    />
  )
}
