import { createSelector } from '@reduxjs/toolkit'

import {
  diff,
  elementChanges,
  resolveOptions,
  runAlgorithm,
  structureAt,
  type AnyAlgorithm,
  type Step,
} from '@graphed/engine'

import { findAlgorithm } from '@/lib/algorithms'

import { selectDocumentOf } from '../document/selectors'
import type { RootState } from '../index'
import { selectDetailedSteps } from '../preferences/selectors'
import type { OptionValue } from './slice'

const NO_OPTIONS: Readonly<Record<string, OptionValue>> = {}

const byAlgorithm = (_state: RootState, algorithm: string) => algorithm

// the document the algorithm runs on: its own structure kind's
const selectInput = (state: RootState, algorithm: string) => {
  const kind = findAlgorithm(algorithm)?.structure.kind
  return kind === undefined ? undefined : selectDocumentOf(state, kind)
}

// a structure's view, built once per version of the document, by the
// algorithm's own structure module (so the player needs no registry of
// every structure)
const views = new WeakMap<object, unknown>()
function viewOf(module: AnyAlgorithm['structure'], structure: object) {
  let view = views.get(structure)
  if (view === undefined) {
    view = module?.view(structure)
    views.set(structure, view)
  }
  return view
}

const selectPlayerOptions = (state: RootState, algorithm: string) =>
  state.player.options[algorithm] ?? NO_OPTIONS

// The algorithm run on its structure's document: a trace, or why it can't
// run. Derived, never stored; recorded again only when that document, the
// algorithm or its options change. null for an unknown algorithm, or one
// whose structure the store keeps no document of.
export const selectRun = createSelector(
  [selectInput, byAlgorithm, selectPlayerOptions],
  (structure, id, options) => {
    const algorithm = findAlgorithm(id)
    if (!algorithm || structure === undefined) return null
    return runAlgorithm(algorithm, structure, options, { lenient: true })
  },
)

// The options the run actually uses: the stored ones that still fit, and
// defaults for the rest. null for an unknown algorithm.
export const selectEffectiveOptions = createSelector(
  [selectInput, byAlgorithm, selectPlayerOptions],
  (structure, id, options): Readonly<Record<string, unknown>> | null => {
    const algorithm = findAlgorithm(id)
    if (!algorithm || typeof structure !== 'object' || structure === null) return null
    const view = viewOf(algorithm.structure, structure)
    const resolved = resolveOptions(algorithm.options, view, options, { lenient: true })
    return resolved.ok ? resolved.options : {}
  },
)

export const selectTrace = (state: RootState, algorithm: string) => {
  const run = selectRun(state, algorithm)
  return run?.ok ? run.trace : null
}

// The trace indexes the timeline shows: every step when "detailed" is on,
// otherwise the major ones. The first and last are always shown.
export const selectVisibleSteps = createSelector(
  [selectTrace, selectDetailedSteps],
  (trace, detailed): readonly number[] => {
    const steps = trace?.steps ?? []
    const last = steps.length - 1
    return steps.flatMap((step, i) =>
      detailed || step.level === 'major' || i === 0 || i === last ? [i] : [],
    )
  },
)

const selectRawIndex = (state: RootState, algorithm: string) =>
  state.player.algorithm === algorithm ? state.player.index : 0

interface PlayerPosition {
  // into the visible steps
  index: number
  total: number
  // into the whole trace
  step: number
}

// Where the timeline is. A position on a hidden (minor) step shows the
// visible step before it, so toggling "detailed" never jumps forward.
export const selectPosition = createSelector(
  [selectVisibleSteps, selectRawIndex],
  (visible, raw): PlayerPosition => {
    let index = 0
    while (index + 1 < visible.length && visible[index + 1]! <= raw) index++
    return { index, total: visible.length, step: visible[index] ?? 0 }
  },
)

export const selectCurrentStep = (state: RootState, algorithm: string): Step | null =>
  selectTrace(state, algorithm)?.steps[selectPosition(state, algorithm).step] ?? null

// What changed since the previous visible step.
// The structure as it is at the step on screen: the algorithm's input,
// or the snapshot of the last step that changed it (a search tree that
// grew). The input when there is no trace.
export const selectStructureAtStep = createSelector(
  [selectTrace, selectPosition, selectInput],
  (trace, position, input): unknown =>
    trace && input !== undefined ? structureAt(trace, position.step, input) : input,
)

// Names an element of the run: by the structure at the step on screen, or
// by the input for one that has since gone; its id when neither has it.
export const selectNamer = createSelector(
  [selectStructureAtStep, selectInput, byAlgorithm],
  (now, input, id): ((element: string) => string) => {
    const module = findAlgorithm(id)?.structure
    const shown = [now, input]
      .filter((s): s is object => typeof s === 'object' && s !== null)
      .map((s) => ({
        view: viewOf(module, s),
        ids: new Set<string>(module?.elements(s)),
      }))
    return (element) => {
      const found = shown.find(({ ids }) => ids.has(element))
      return found && module ? module.name(found.view, element) : element
    }
  },
)

export const selectStepDiff = createSelector(
  [selectTrace, selectVisibleSteps, selectPosition],
  (trace, visible, position) => {
    const current = trace?.steps[position.step]
    if (!current) return null
    const previous = position.index > 0 ? visible[position.index - 1]! : undefined
    const before = previous === undefined ? undefined : trace.steps[previous]
    return diff(before, current)
  },
)

// the steps a change is between: the previous visible step and this one
const selectChangeSpan = createSelector(
  [selectVisibleSteps, selectPosition],
  (visible, position) =>
    position.index === 0 ? null : { from: visible[position.index - 1]!, to: position.step },
)

// The elements that came or went since the previous visible step, for
// algorithms that change their structure (a key inserted, a node deleted).
export const selectStructureChanges = createSelector(
  [selectTrace, selectChangeSpan, selectInput, byAlgorithm],
  (trace, span, input, id) => {
    const module = findAlgorithm(id)?.structure
    if (!trace || !module || input === undefined || !span) return null
    return elementChanges(
      module,
      structureAt(trace, span.from, input),
      structureAt(trace, span.to, input),
    )
  },
)

export const selectIsPlaying = (state: RootState, algorithm: string) =>
  state.player.playing && state.player.algorithm === algorithm
