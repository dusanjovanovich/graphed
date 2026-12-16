import { isElementRef, type Step } from '@graphed/engine'
import { RoleSwatch } from '@graphed/viz'
import { toVizRole, isEdgeElement } from '@/features/canvas'
import { engineMessage } from '@/i18n'
import { m } from '@/paraglide/messages.js'
import { useActiveStructure } from '@/routing'

import { runParts } from './structures'
import { usePlayer } from './use-player'

// The elements a step's message names, in order, once each.
function namedElements(step: Step): string[] {
  const ids = Object.values(step.message.params ?? {})
    .filter(isElementRef)
    .map((ref) => ref.el)
  return [...new Set(ids)]
}

// The current step, told across the top of the canvas: where we are in the
// run, the sentence at reading size, and the elements it names in the
// look they have on the canvas. Announced politely as the player moves.
export function NarrationBar() {
  const { step, name, position, run } = usePlayer()
  const { ResultAction } = runParts(useActiveStructure())
  if (!step) return null
  const last = position.index === position.total - 1
  return (
    <div className="flex items-center gap-gutter border-b border-border-subtle bg-surface-2 px-gutter py-2">
      <span className="shrink-0 font-mono text-caption text-muted-foreground tabular-nums">
        {m.timeline_position({ index: position.index + 1, total: position.total })}
      </span>
      <output aria-label={m.run_step()} className="min-w-0 text-read">
        {engineMessage(step.message, name)}
      </output>
      <span aria-hidden className="ml-auto flex shrink-0 gap-stack max-sm:hidden">
        {namedElements(step).map((id) => (
          <span key={id} className="flex items-center gap-1 font-mono text-caption">
            <RoleSwatch
              role={toVizRole(step.roles[id])}
              element={isEdgeElement(id) ? 'edge' : 'node'}
              className="size-3.5"
            />
            {name(id)}
          </span>
        ))}
      </span>
      {last && ResultAction && run?.ok && <ResultAction result={run.trace.result} />}
    </div>
  )
}
