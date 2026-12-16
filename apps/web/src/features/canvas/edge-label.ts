import type { EdgeLabelFn } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'

// A graph edge's name: its ends, then its weight on a weighted graph
export const edgeLabel: EdgeLabelFn = (from, to, weight) =>
  weight === undefined ? m.canvas_edge({ from, to }) : m.canvas_edgeWeighted({ from, to, weight })
