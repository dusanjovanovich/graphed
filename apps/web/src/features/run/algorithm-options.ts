import {
  algorithmKeys,
  canRun,
  type AlgorithmCategory,
  type AnyAlgorithm,
  type OptionKind,
  type Structure,
} from '@graphed/engine'
import { engineMessage, engineText } from '@/i18n'
import { algorithmsFor } from '@/lib/algorithms'

// The algorithms the Run view offers for a structure, grouped by what they
// solve: a short label, the full name, what it does in a few words, its
// cost, and why it can't run on this structure (if it can't).
export function algorithmGroups(kind: string, structure: Structure) {
  const groups = new Map<AlgorithmCategory, ReturnType<typeof describe>[]>()
  for (const algorithm of algorithmsFor(kind)) {
    const described = describe(algorithm, structure)
    groups.set(algorithm.category, [...(groups.get(algorithm.category) ?? []), described])
  }
  return [...groups].map(([category, algorithms]) => ({
    category,
    label: engineText(algorithmKeys.category({ category })),
    algorithms,
  }))
}

function describe(algorithm: AnyAlgorithm, structure: Structure) {
  const check = canRun(algorithm, structure)
  return {
    value: algorithm.id,
    label: engineText(algorithmKeys.short(algorithm)),
    title: engineText(algorithmKeys.name(algorithm)),
    hint: engineText(algorithmKeys.hint(algorithm)),
    time: algorithm.complexity.time,
    // the first unmet requirement, said the way the Run view says it
    blocked: check.ok ? undefined : engineMessage(check.reasons[0]!),
  }
}

// An algorithm's option specs, by name, typed for the app's use
export function optionSpecs(
  algorithm: AnyAlgorithm,
): [string, { kind: OptionKind; label: string }][] {
  return Object.entries(algorithm.options)
}

// The name of the algorithm's node option (its start), if it has one
export function nodeOptionOf(algorithm: AnyAlgorithm): string | undefined {
  return optionSpecs(algorithm).find(([, spec]) => spec.kind === 'node')?.[0]
}
