import { Activity, ViewTransition, type ReactNode } from 'react'
import { useLocation, useOutlet } from 'react-router'

import { useKeptState } from '@graphed/hooks'
import {
  useCurrentView,
  useStructure,
  ViewStructure,
  type StructureKind,
  type View,
} from '@/routing'

// The views kept alive, in the order they were first opened: what each
// last rendered, for which address and which structure.
type Kept = readonly {
  view: View
  node: ReactNode
  key: string
  structure: StructureKind | null
}[]

// The shell's view. Build, Run and Learn stay mounted once opened, hidden
// with <Activity> while another shows: switching back keeps their DOM,
// scroll and state and costs no remount. A hidden view's effects are
// cleaned up as if it had unmounted (Run pauses playback), and run again
// when it shows. Anything else (not found) renders beside them.
//
// Switching views cross-fades (React's <ViewTransition>: a view entering
// or leaving inside a navigation, which the router runs as a transition).
// Only that: updates inside a view (a step, an edit, another note) don't
// animate, and the top bar and rail hold still.
export function ViewHost() {
  const outlet = useOutlet()
  const view = useCurrentView()
  const { key } = useLocation()
  const structure = useStructure()
  // kept across a remount (a language switch), so hidden views come back
  // as they were and show the new language when next opened
  const [kept, setKept] = useKeptState<Kept>('view-host', [])
  if (view && kept.find((k) => k.view === view)?.key !== key) {
    const next = { view, node: outlet, key, structure }
    // in place, so no view's DOM moves
    setKept(
      kept.some((k) => k.view === view)
        ? kept.map((k) => (k.view === view ? next : k))
        : [...kept, next],
    )
  }
  // a hidden view keeps the structure it showed, so it never renders
  // another structure's parts
  // a page that isn't a view (not found) shows beside the kept views, which
  // stay mounted and hidden, so going back finds them as they were
  return (
    <>
      {kept.map((k) => (
        <Activity key={k.view} mode={k.view === view ? 'visible' : 'hidden'}>
          <ViewTransition default="none" enter="auto" exit="auto">
            <ViewStructure value={k.view === view ? structure : k.structure}>
              {k.view === view ? outlet : k.node}
            </ViewStructure>
          </ViewTransition>
        </Activity>
      ))}
      {!view && outlet}
    </>
  )
}
