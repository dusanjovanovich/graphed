import { createSlice, original, type Draft, type PayloadAction } from '@reduxjs/toolkit'

import {
  addEdge,
  addNode,
  DEFAULT_WEIGHT,
  graphPresets,
  STARTER_PRESET,
  relabel,
  removeElements,
  setDirected,
  setWeight,
  setWeighted,
  type EdgeId,
  type ElementId,
  type Graph,
  type NodeId,
} from '@graphed/engine'

import { documentLoaded, loadedOf } from '../loaded'

// The graph document: what the user builds on /graph, undoable and
// shareable.

export function starterGraph(): Graph {
  const preset = graphPresets.find((p) => p.id === STARTER_PRESET) ?? graphPresets[0]!
  return preset.build()
}

// Reducers only delegate to the engine's pure ops. They work on the original
// state, not the Immer draft, so a no-op returns the same object and the
// history wrapper can skip it.
const base = (draft: Draft<Graph>): Graph => original(draft)

export const graphSlice = createSlice({
  name: 'document',
  initialState: starterGraph,
  reducers: {
    nodeAdded: (g, action: PayloadAction<{ id?: NodeId; label?: string }>) =>
      addNode(base(g), action.payload),
    // in a weighted graph, every new edge gets the default weight
    edgeAdded(g, action: PayloadAction<{ source: NodeId; target: NodeId; id?: EdgeId }>) {
      const { source, target, id } = action.payload
      const graph = base(g)
      return addEdge(graph, source, target, {
        id,
        weight: graph.weighted ? DEFAULT_WEIGHT : undefined,
      })
    },
    elementsRemoved: (g, action: PayloadAction<ElementId[]>) =>
      removeElements(base(g), action.payload),
    nodeRelabeled: (g, action: PayloadAction<{ id: NodeId; label: string }>) =>
      relabel(base(g), action.payload.id, action.payload.label),
    directedSet: (g, action: PayloadAction<boolean>) => setDirected(base(g), action.payload),
    weightedSet: (g, action: PayloadAction<boolean>) => setWeighted(base(g), action.payload),
    edgeWeightSet: (g, action: PayloadAction<{ id: EdgeId; weight: number }>) =>
      setWeight(base(g), action.payload.id, action.payload.weight),
  },
  extraReducers: (builder) => {
    // a whole new graph (a preset, a random graph, an import, a link);
    // undoable, so a misclick can be taken back. Another kind's load
    // leaves the graph as it is.
    builder.addCase(documentLoaded, (g, action) => loadedOf(action.payload, 'graph') ?? g)
  },
})

export const {
  nodeAdded,
  edgeAdded,
  elementsRemoved,
  nodeRelabeled,
  directedSet,
  weightedSet,
  edgeWeightSet,
} = graphSlice.actions

// a graph as the new document
export const graphLoaded = (graph: Graph) => documentLoaded({ kind: 'graph', structure: graph })
