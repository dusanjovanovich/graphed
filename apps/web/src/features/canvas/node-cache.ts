import type { VizGraphData } from '@graphed/viz'

type VizNode = VizGraphData['nodes'][number]

// Viz nodes kept across versions of a structure: the canvas sees an edit
// or a step as the same nodes moving only when they are the same objects.
// The most recently used ones are kept, up to a bound, so a long session
// doesn't grow it.
export function nodeCache(limit = 1024) {
  const known = new Map<string, VizNode>()
  return (key: string, make: () => VizNode): VizNode => {
    let node = known.get(key)
    if (node) known.delete(key)
    else node = make()
    known.set(key, node)
    if (known.size > limit) {
      for (const oldest of known.keys()) {
        known.delete(oldest)
        break
      }
    }
    return node
  }
}
