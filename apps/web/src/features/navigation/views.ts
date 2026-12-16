import { BookOpen, Pencil, Play, type LucideIcon } from 'lucide-react'

import { m } from '@/paraglide/messages.js'
import { paths, type StructureKind, type View } from '@/routing'

export interface ViewItem {
  view: View
  to: string
  icon: LucideIcon
  label: string
}

// Build, Run and Learn as links, in order: the top-bar tabs, the phone's
// bottom bar and the palette all list these. Run and Learn open on
// `algorithm` when there is one, under the structure `kind`. A function, so labels follow the language.
export const viewItems = (kind: StructureKind, algorithm?: string): readonly ViewItem[] => [
  { view: 'build', to: paths.build(kind), icon: Pencil, label: m.rail_build() },
  { view: 'run', to: paths.run(kind, algorithm), icon: Play, label: m.rail_run() },
  { view: 'learn', to: paths.learn(kind, algorithm), icon: BookOpen, label: m.rail_learn() },
]
