import type { Point } from '@graphed/viz'

const BESIDE = { x: 80, y: 20 }
const STAGGER = 12

// Where a node added from the command bar goes: beside the selected node, or
// near the middle of the view, staggered so repeated adds don't stack.
export function placeNewNode(anchor: Point | undefined, centre: Point, count: number): Point {
  if (anchor) return { x: anchor.x + BESIDE.x, y: anchor.y + BESIDE.y }
  const spread = (count % 5) * STAGGER
  return { x: centre.x + spread, y: centre.y + spread }
}
