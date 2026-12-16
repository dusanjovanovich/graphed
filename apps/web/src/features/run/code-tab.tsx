import { PaneSection } from '@graphed/ui'
import { CodeView } from '@/features/code'

import { usePlayer } from './use-player'

// The algorithm's code, with the line the current step is on highlighted.
export function CodeTab() {
  const { algorithm, step } = usePlayer()
  return (
    <PaneSection className="px-0">
      <CodeView algorithm={algorithm} line={step?.line} />
    </PaneSection>
  )
}
