import type { ReactNode, RefObject } from 'react'

import { Stack } from '@graphed/ui'
import type { StructureKind } from '@/routing'

import { LearnMenu, LearnNav } from './learn-nav'

// Learn's page frame, for a note and for the C++ page alike: the notes down
// the left (a menu above the page where that column doesn't fit), the page
// in the middle, and `aside` on the right from xl. `scroller` is the part
// that scrolls, for the page's scroll spy and kept place.
export function LearnShell({
  scroller,
  kind,
  current,
  aside,
  children,
}: {
  scroller: RefObject<HTMLDivElement | null>
  kind: StructureKind
  // the nav's entry for this page: an algorithm's id, or the C++ page's
  current: string
  aside: ReactNode
  children: ReactNode
}) {
  return (
    <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto bg-dots-subtle">
      {/* design-allow: menu, page and "on this page" columns */}
      <div className="mx-auto grid min-h-full max-w-7xl border-x border-border-subtle bg-surface-1 lg:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[13rem_minmax(0,1fr)_16rem]">
        <div className="max-lg:hidden">
          <div className="sticky top-0 p-gutter pt-8">
            <LearnNav kind={kind} current={current} />
          </div>
        </div>
        <Stack gap="section" className="min-w-0 px-gutter py-8 sm:px-10">
          {/* where the nav column doesn't fit, the notes are a menu */}
          <div className="-ml-2.5 lg:hidden">
            <LearnMenu kind={kind} current={current} />
          </div>
          {children}
        </Stack>
        <div className="max-xl:hidden">
          <div className="sticky top-0 flex flex-col gap-section p-gutter pt-8">{aside}</div>
        </div>
      </div>
    </div>
  )
}
