import { Play } from 'lucide-react'
import { Link } from 'react-router'

import type { AnyAlgorithm } from '@graphed/engine'
import { Button, Heading } from '@graphed/ui'
import { runYours } from '@/features/note'
import { m } from '@/paraglide/messages.js'
import { paths, useActiveStructure } from '@/routing'

import { learnParts } from './structures'

// Beside the note: the structure you have, as a picture, and the way to run
// the algorithm on it. An outline button: the note's own Try it (which
// picks an example) is the page's one primary action.
export function RunCard({ algorithm }: { algorithm: AnyAlgorithm }) {
  const kind = useActiveStructure()
  const { Picture } = learnParts(kind)
  return (
    <section
      aria-labelledby="run-card"
      className="flex flex-col gap-stack border border-border-subtle bg-surface-2 p-gutter"
    >
      <Heading level={2} eyebrow id="run-card">
        {m.learn_seeItRun()}
      </Heading>
      <div className="flex h-28 items-center justify-center border border-border-subtle bg-canvas p-2">
        <Picture />
      </div>
      <Button asChild size="sm" variant="outline">
        <Link to={paths.run(algorithm.structure.kind, algorithm.id)}>
          <Play aria-hidden />
          {runYours[kind]()}
        </Link>
      </Button>
    </section>
  )
}
