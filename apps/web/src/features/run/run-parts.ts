import type { UnknownAction } from '@reduxjs/toolkit'
import type { ComponentType, ReactNode } from 'react'

import type { Trace } from '@graphed/engine'
import type { VizTone } from '@graphed/viz'

// One option's field in the Run command bar.
export interface FieldProps {
  algorithm: string
  name: string
  label: string
  value: unknown
}
export type OptionWidget = ComponentType<FieldProps>

// A one-click fix for an unmet requirement (undoable, like any edit).
export interface Fix {
  label: () => string
  action: () => UnknownAction
}

// What a structure brings to the Run view; the timeline, the panes, the
// narration and the player are shared.
export interface RunParts {
  // the ways back when an algorithm can't run, named for the structure
  texts: { openBuild: () => string; example: () => string; blocked: () => string }
  // the read-only canvas with the current step; `children` is what
  // covers its top (the narration), `fitTop` how tall that is
  Canvas: ComponentType<{ fitTop: number; children: ReactNode }>
  // fields for the option kinds the structure adds (the graph's node)
  widgets: Readonly<Record<string, OptionWidget>>
  // fixes by the requirement message they answer
  fixes: Readonly<Record<string, Fix>>
  // what the last step offers to do with the run's result (a tree that was
  // grown or pruned: use it), if anything
  ResultAction?: ComponentType<{ result: unknown }> | undefined
  // the marks the canvas shows on its nodes during this run (a red-black
  // tree's colours, a trie's word ends), so the key lists them
  tones?: ((trace: Trace) => readonly VizTone[]) | undefined
  // the shape of the nodes, for the key's swatches (disc when absent)
  nodeShape?: 'square' | undefined
}
