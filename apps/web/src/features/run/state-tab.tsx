import { TriangleAlert, CircleAlert } from 'lucide-react'

import { DEFAULT_STEP_CAP, type Trace } from '@graphed/engine'
import { Hint, PaneSection, Stack } from '@graphed/ui'
import { isEdgeElement } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { useActiveStructure, type StructureKind } from '@/routing'

import { AuxViewPanel } from './aux-view'
import { CanvasKey } from './canvas-key'
import type { UsedRoles } from './role-names'
import { StepChanges } from './step-changes'
import { runParts } from './structures'
import { usePlayer } from './use-player'

function rolesOf(trace: Trace | undefined, structure: StructureKind): UsedRoles {
  const nodes = new Set<string>()
  const edges = new Set<string>()
  for (const step of trace?.steps ?? []) {
    for (const [id, role] of Object.entries(step.roles))
      (isEdgeElement(id) ? edges : nodes).add(role)
  }
  const tones = trace === undefined ? [] : (runParts(structure).tones?.(trace) ?? [])
  return { nodes, edges, tones }
}

// The algorithm's working state at this step: its aux structures, the key
// to the canvas (which folds), and what changed.
export function StateTab() {
  const { run, step, diff, changes, name, algorithm } = usePlayer()
  const structure = useActiveStructure()
  const trace = run?.ok === true ? run.trace : undefined
  const truncated = trace?.truncated === true
  const used = rolesOf(trace, structure)
  // the panels are numbered down the tab, like the lines of a trace
  const auxCount = step?.aux.length ?? 0
  return (
    <PaneSection>
      <Stack gap="section">
        {/* nothing to show while it can't run: say where the reason is */}
        {run?.ok === false && (
          <Hint icon={<CircleAlert aria-hidden />}>{runParts(structure).texts.blocked()}</Hint>
        )}
        {truncated && (
          <Hint icon={<TriangleAlert aria-hidden />} tone="warning">
            {m.run_truncated({ count: DEFAULT_STEP_CAP })}
          </Hint>
        )}
        {step?.aux.map((view, i) => (
          <AuxViewPanel
            key={view.id}
            view={view}
            index={i + 1}
            ctx={{ step, name, change: diff?.aux.find((change) => change.id === view.id) }}
          />
        ))}
        <CanvasKey
          index={auxCount + 1}
          used={used}
          structure={structure}
          algorithm={algorithm.id}
        />
        {/* last: what changed differs in length at every step, and below
            the key nothing moves when it does */}
        {diff && <StepChanges diff={diff} changes={changes} name={name} index={auxCount + 2} />}
      </Stack>
    </PaneSection>
  )
}
