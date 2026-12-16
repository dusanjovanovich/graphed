import type { ComponentProps } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'

import type { AnyAlgorithm } from '@graphed/engine'
import { Heading, PaneSection } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { paths } from '@/routing'

import { noteComponents } from './components'
import { NoteBody } from './note-body'

// in a pane, a note's sections read like the pane's own (Queue, Visited)
const paneComponents = {
  ...noteComponents,
  h2: ({ children }: ComponentProps<'h2'>) => (
    <Heading level={3} eyebrow className="mt-2">
      {children}
    </Heading>
  ),
}

// An algorithm's note at pane size, for Run's Learn tab, with the way to
// the full page (which adds the code and the other notes).
export function NotePane({ algorithm }: { algorithm: AnyAlgorithm }) {
  return (
    <PaneSection className="flex flex-col gap-section">
      <NoteBody
        algorithm={algorithm.id}
        components={paneComponents}
        className="max-w-none gap-3 text-body"
        placeholder="min-h-40"
      />
      <Link
        to={paths.learn(algorithm.structure.kind, algorithm.id)}
        className="flex items-center gap-1 self-start text-label text-accent-flame focus-ring hover:text-foreground"
      >
        {m.learn_readFull()}
        <ArrowRight aria-hidden className="size-3.5" />
      </Link>
    </PaneSection>
  )
}
