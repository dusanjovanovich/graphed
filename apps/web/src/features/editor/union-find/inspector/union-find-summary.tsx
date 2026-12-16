import { UF_LIMITS } from '@graphed/engine'
import { PropertyList } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectUnionFindView } from '@/store/union-find'

import { LimitHint } from '../../inspector/limit-hint'

// The forest as a whole: how many elements, in how many sets.
export function UnionFindSummary() {
  const view = useAppSelector(selectUnionFindView)
  return (
    <>
      <PropertyList
        items={[
          { term: m.unionFindInspector_elements(), value: view.elements().length },
          { term: m.unionFindInspector_sets(), value: view.roots().length },
        ]}
      />
      {view.elements().length >= UF_LIMITS.elements && (
        <LimitHint>{m.unionFindInspector_full({ max: UF_LIMITS.elements })}</LimitHint>
      )}
    </>
  )
}
