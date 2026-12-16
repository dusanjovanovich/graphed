import {
  isBranchId,
  isBtreeLinkId,
  isEdgeId,
  isHuffmanLinkId,
  isLinkId,
  isSegLinkId,
  isTrieLinkId,
  isUfLinkId,
  type AnnotationMap,
  type GraphView,
  type RoleMap,
} from '@graphed/engine'
import { isVizRole, type VizGraphData, type VizRole, type VizRoles } from '@graphed/viz'

// The graph with nodes in label order, which is the order tidy layouts
// place them in (so a circle reads A, B, C, ... clockwise).
export function layoutOrder(view: GraphView): VizGraphData {
  return {
    directed: view.directed,
    nodes: view.nodes().map((id) => ({ id, label: view.label(id) })),
    edges: view.model.edges,
  }
}

// A step's roles as the canvas knows them. A role viz has no look for is
// dropped (the conformance suite keeps engine roles within viz's).
export function toVizRoles(roles: RoleMap | undefined): VizRoles {
  const result: Record<string, VizRole> = {}
  for (const [id, role] of Object.entries(roles ?? {})) if (isVizRole(role)) result[id] = role
  return result
}

export const toVizRole = (role: string | undefined): VizRole | undefined =>
  isVizRole(role) ? role : undefined

const NO_BADGES: AnnotationMap = {}

// A step's annotations as node badges.
export const toBadges = (annotations: AnnotationMap | undefined): AnnotationMap =>
  annotations ?? NO_BADGES

// Whether an element is drawn as a line (a graph's edge, a tree's branch,
// a link of any other tree or forest) rather than a node: the
// structures' ids don't overlap.
export const isEdgeElement = (id: string) =>
  isEdgeId(id) ||
  isBranchId(id) ||
  isLinkId(id) ||
  isBtreeLinkId(id) ||
  isTrieLinkId(id) ||
  isHuffmanLinkId(id) ||
  isUfLinkId(id) ||
  isSegLinkId(id)
