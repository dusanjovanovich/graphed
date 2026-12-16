import type { ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'

import { Hint } from '@graphed/ui'

// What a structure at its size limit shows in its summary: adding does
// nothing now, and this says why.
export function LimitHint({ children }: { children: ReactNode }) {
  return (
    <Hint live tone="danger" size="caption" icon={<TriangleAlert aria-hidden />}>
      {children}
    </Hint>
  )
}
