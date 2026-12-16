import { ufLinkOf, type UfForestView } from '@graphed/engine'
import type { VizGraphData } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'
import { nodeCache } from './node-cache'

// Viz nodes kept across versions of the forest, so a union or a path
// compression reads as the same nodes moving.
const vizNode = nodeCache()

// A forest as viz draws it: roots first (each set's tree side by side, in
// label order), then every other element, each labelled by its letter and
// linked to its parent above it.
export function unionFindToViz(view: UfForestView): VizGraphData {
  const roots = view.roots()
  const rest = view.elements().filter((id) => view.parent(id) !== null)
  return {
    directed: false,
    nodes: [...roots, ...rest].map((id) => {
      const label = view.label(id)
      return vizNode(`${id} ${label}`, () => ({ id, label }))
    }),
    edges: rest.map((id) => ({ id: ufLinkOf(id), source: view.parent(id)!, target: id })),
  }
}

// each root's rank, as a badge, where it is above 0
export const unionFindRanks = (view: UfForestView): Readonly<Record<string, string>> =>
  Object.fromEntries(
    view
      .roots()
      .filter((id) => view.rank(id) > 0)
      .map((id) => [id, m.unionFindCanvas_rank({ rank: view.rank(id) })]),
  )

// an element's accessible name
export const unionFindNodeLabel = (label: string) => m.unionFindCanvas_node({ label })
