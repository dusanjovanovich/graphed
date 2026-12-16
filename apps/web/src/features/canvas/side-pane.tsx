import { useId, type ReactNode } from 'react'

import { Pane, PaneResizer } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { PANE_WIDTH, paneWidthChanged, selectPaneOpen, selectPaneWidth } from '@/store/preferences'

// The pane beside the canvas in Build and Run, on desktop: as wide as the
// user dragged it, hidden when they closed it (\). Phones show the same
// content in a sheet instead.
// `from`: the width it shows from; below it the view shows the content its
// own way.
export function SidePane({
  children,
  from = 'md',
}: {
  children: ReactNode
  from?: 'md' | 'lg' | undefined
}) {
  const dispatch = useAppDispatch()
  const width = useAppSelector(selectPaneWidth)
  const open = useAppSelector(selectPaneOpen)
  const id = useId()
  if (!open) return null
  return (
    <Pane id={id} className={from === 'lg' ? 'max-lg:hidden' : 'max-md:hidden'} style={{ width }}>
      <PaneResizer
        label={m.pane_resize()}
        controls={id}
        size={width}
        onSize={(size) => dispatch(paneWidthChanged(size))}
        min={PANE_WIDTH.min}
        max={PANE_WIDTH.max}
        initial={PANE_WIDTH.initial}
      />
      {children}
    </Pane>
  )
}
