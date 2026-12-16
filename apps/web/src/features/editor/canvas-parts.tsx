import type { ReactNode } from 'react'

import { Text } from '@graphed/ui'

// The line in the middle of a canvas with nothing in it.
export function CanvasEmpty({ children }: { children: ReactNode }) {
  return (
    <Text
      as="p"
      tone="muted"
      className="pointer-events-none absolute inset-x-0 top-1/2 text-center"
    >
      {children}
    </Text>
  )
}
