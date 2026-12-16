import { Link } from 'react-router'

import {
  algorithmKeys,
  canRun,
  type Message,
  type RunOutcome,
  type Structure,
} from '@graphed/engine'
import { Button, ErrorState, Inline } from '@graphed/ui'
import { engineMessage, engineText } from '@/i18n'
import { m } from '@/paraglide/messages.js'
import { paths, useActiveStructure } from '@/routing'
import { useAppDispatch } from '@/store'
import { loadPreset } from '@/store/presets'

import type { Fix } from './run-parts'
import { runParts } from './structures'
import { usePlayer } from './use-player'

type Failure = Extract<RunOutcome<unknown, string>, { ok: false }>

// a fix only when one change makes the algorithm runnable (the
// structure's fixes, by the requirement they answer)
const fixFor = (fixes: Readonly<Record<string, Fix>>, [reason, ...others]: readonly Message[]) =>
  reason && others.length === 0 && Object.hasOwn(fixes, reason.key) ? fixes[reason.key] : undefined

// Why the algorithm can't run on this graph (its requirements, a bad
// option), with ways out: fix the graph in place when one change does it,
// load an example it can run on, or go and edit. A bug report when it
// failed.
export function RunProblem({ run }: { run: Failure }) {
  const { algorithm } = usePlayer()
  const dispatch = useAppDispatch()
  const name = engineText(algorithmKeys.name(algorithm))
  const reasons = run.reasons.map((reason) => engineMessage(reason))
  const internal = run.code === 'internal'
  const structure = useActiveStructure()
  const parts = runParts(structure)
  const { texts } = parts
  const fix = internal ? undefined : fixFor(parts.fixes, run.reasons)
  const example = algorithm.structure.presets.find(
    (preset: { build(): Structure }) => canRun(algorithm, preset.build()).ok,
  )
  return (
    <div className="pointer-events-auto m-3 border border-border-subtle bg-surface-2">
      <ErrorState
        title={internal ? m.run_failed({ algorithm: name }) : m.run_cannotRun({ algorithm: name })}
        description={
          internal
            ? undefined
            : // the description is a paragraph, so one line per reason
              reasons.map((reason) => (
                <span key={reason} className="block">
                  {reason}
                </span>
              ))
        }
        {...(internal ? { details: reasons.join('\n'), detailsLabel: m.error_details() } : {})}
        actions={
          internal ? undefined : (
            <Inline gap="stack" wrap>
              {fix && (
                <Button size="sm" onClick={() => dispatch(fix.action())}>
                  {fix.label()}
                </Button>
              )}
              {example && (
                <Button
                  size="sm"
                  variant={fix ? 'outline' : 'default'}
                  onClick={() => void dispatch(loadPreset(algorithm.structure.kind, example.id))}
                >
                  {texts.example()}
                </Button>
              )}
              <Button asChild size="sm" variant="outline">
                <Link to={paths.build(algorithm.structure.kind)}>{texts.openBuild()}</Link>
              </Button>
            </Inline>
          )
        }
      />
    </div>
  )
}
