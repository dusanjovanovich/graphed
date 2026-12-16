import { Link } from 'react-router'
import { Play } from 'lucide-react'

import { algorithmKeys } from '@graphed/engine'
import { algorithmsFor } from '@/lib/algorithms'
import { FAILED } from '@/lib/resource'
import { Button, CopyButton, proseElements } from '@graphed/ui'
import { engineText } from '@/i18n'
import { m } from '@/paraglide/messages.js'
import { paths, useActiveStructure } from '@/routing'

import { starterTextOf, useImplementation } from './cpp-sources'

// The components a C++ page's note uses besides <Code> (passed to the
// MDX document, not imported by it, so notes stay text).

// An algorithm's sub-heading, named as the app names it, its anchor the
// algorithm's id: each algorithm's note links to /<kind>/learn/cpp#<id>.
export function AlgorithmHeading({ id }: { id: string }) {
  const algorithm = algorithmsFor(useActiveStructure()).find((each) => each.id === id)
  if (!algorithm) throw new Error(`No algorithm ${id}`)
  return <proseElements.h3 id={id}>{engineText(algorithmKeys.name(algorithm))}</proseElements.h3>
}

// Opens Run on the algorithm.
export function RunLink({ id }: { id: string }) {
  return (
    <Button asChild size="sm" variant="outline" className="self-start">
      <Link to={paths.run(useActiveStructure(), id)}>
        <Play aria-hidden />
        {m.learn_seeItRun()}
      </Link>
    </Button>
  )
}

// Copies the starter, the structure's headers to fill in; nothing while
// the structure has none.
export function CopyStarter() {
  const kind = useActiveStructure()
  const implementation = useImplementation(kind)
  if (implementation === FAILED || implementation.starters.length === 0) return null
  return (
    <CopyButton
      variant="outline"
      size="sm"
      text={() => starterTextOf(kind)}
      label={m.cpp_copyStarter()}
      copiedLabel={m.cpp_copied()}
      failedLabel={m.cpp_copyFailed()}
    />
  )
}
