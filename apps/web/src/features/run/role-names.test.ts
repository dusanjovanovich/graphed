import { describe, expect, it } from 'vitest'

import { legendLabels, runEdgeLabel, withRole } from './role-names'

describe('the canvas key', () => {
  it('lists the plain look alone when nothing is used', () => {
    const labels = legendLabels()
    expect(Object.keys(labels.nodes)).toEqual(['idle'])
    expect(Object.keys(labels.edges)).toEqual(['idle'])
  })

  it('adds only the roles the trace uses', () => {
    const labels = legendLabels({ nodes: new Set(['current']), edges: new Set(['tree']) })
    expect(Object.keys(labels.nodes)).toEqual(['idle', 'current'])
    expect(Object.keys(labels.edges)).toEqual(['idle', 'tree'])
  })
})

const base = (label: string) => `Node ${label}`

describe('withRole', () => {
  const named = withRole(base)

  it('ends a node name with its role', () => {
    expect(named('A', 0, undefined, 'current')).toBe('Node A, Current')
    expect(named('A', 0, undefined, 'visited')).toBe('Node A, Visited')
  })

  it('keeps the plain name when the node has no role', () => {
    expect(named('A', 0, undefined, 'idle')).toBe('Node A')
  })

  it('passes the node through to the label function', () => {
    const seen: unknown[] = []
    const label = (...args: unknown[]) => {
      seen.push(args)
      return 'x'
    }
    withRole(label)('B', 2, 'red', 'done')
    expect(seen).toEqual([['B', 2, 'red', 'done']])
  })
})

describe('runEdgeLabel', () => {
  it('names an edge by its ends, with its weight when it has one', () => {
    expect(runEdgeLabel('A', 'B', undefined, 'idle')).toBe('Edge A to B')
    expect(runEdgeLabel('A', 'B', 4, 'idle')).toBe('Edge A to B, weight 4')
  })

  it('ends with the role the edge plays in the step', () => {
    expect(runEdgeLabel('A', 'B', 4, 'tree')).toBe('Edge A to B, weight 4, Tree edge')
  })
})
