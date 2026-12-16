import { useState } from 'react'

import type { CanvasTarget } from '@graphed/viz'

// An open context menu: what it's for, and where (viewport pixels).
export interface CanvasMenu {
  target: CanvasTarget
  at: { x: number; y: number }
}

// The context menu's state, for a canvas's onContextMenu handler. `onOpen`
// runs first, e.g. to select what was clicked.
export function useCanvasMenu(onOpen?: (target: CanvasTarget) => void) {
  const [menu, setMenu] = useState<CanvasMenu | null>(null)
  return {
    menu,
    open: (target: CanvasTarget, { clientX, clientY }: { clientX: number; clientY: number }) => {
      onOpen?.(target)
      setMenu({ target, at: { x: clientX, y: clientY } })
    },
    close: () => setMenu(null),
  }
}
