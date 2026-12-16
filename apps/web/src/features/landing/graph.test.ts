import { describe, expect, it } from 'vitest'

import {
  childrenOf,
  EDGES,
  edgeDrawn,
  isSatellite,
  nodeState,
  queueAt,
  STOPS,
  type NodeId,
} from './graph'

// a breadth-first search over EDGES from `you`, in the order they're listed
function bfs(): NodeId[] {
  const order: NodeId[] = []
  const queue: NodeId[] = ['you']
  while (queue.length > 0) {
    const node = queue.shift()!
    order.push(node)
    queue.push(...childrenOf(node))
  }
  return order
}

describe('the landing graph', () => {
  it('is walked breadth-first: the stops are the order a BFS from you dequeues', () => {
    expect(bfs()).toEqual(STOPS)
    // a tree: every node but you has one edge into it
    for (const id of STOPS.slice(1)) expect(EDGES.filter(([, b]) => b === id)).toHaveLength(1)
  })

  it('hangs its side trips off the spine: a satellite leads nowhere further', () => {
    expect(STOPS.filter(isSatellite)).toEqual(['trees', 'sets', 'cpp'])
    for (const id of STOPS.filter(isSatellite)) expect(childrenOf(id)).toEqual([])
  })

  it('shows the nodes as the canvas does during a BFS', () => {
    expect(nodeState('you', 0)).toBe('current')
    expect(nodeState('build', 0)).toBe('frontier')
    expect(nodeState('run', 0)).toBe('unseen')
    // at Graphs, both its ends wait in the queue
    expect(nodeState('graphs', 1.6)).toBe('current')
    expect(nodeState('build', 1.6)).toBe('done')
    expect(nodeState('trees', 2)).toBe('frontier')
    expect(nodeState('keys', 2)).toBe('frontier')
    expect(nodeState('sets', 2)).toBe('unseen')
  })

  it('says what the queue holds at each stop', () => {
    expect(queueAt(0)).toEqual({ current: 'you', added: ['build'], queue: ['build'] })
    expect(queueAt(2)).toEqual({
      current: 'graphs',
      added: ['trees', 'keys'],
      queue: ['trees', 'keys'],
    })
    expect(queueAt(3)).toEqual({ current: 'trees', added: [], queue: ['keys'] })
    expect(queueAt(7)).toEqual({ current: 'learn', added: ['cpp', 'free'], queue: ['cpp', 'free'] })
    expect(queueAt(11)).toEqual({ current: 'open', added: [], queue: [] })
  })

  it('draws the edge that leads to each stop while the camera travels it', () => {
    expect(edgeDrawn(['you', 'build'], 0)).toBe(0)
    expect(edgeDrawn(['you', 'build'], 0.5)).toBeCloseTo(0.5)
    expect(edgeDrawn(['graphs', 'trees'], 3)).toBe(1)
    // from a satellite, the walk goes on from where it branched
    expect(edgeDrawn(['graphs', 'keys'], 3.5)).toBeCloseTo(0.5)
    expect(edgeDrawn(['learn', 'cpp'], 7.5)).toBeCloseTo(0.5)
    expect(edgeDrawn(['learn', 'free'], 8)).toBe(0)
    expect(edgeDrawn(['learn', 'free'], 8.5)).toBeCloseTo(0.5)
    expect(edgeDrawn(['next', 'open'], 11)).toBe(1)
    // scrolling back up undraws what lies ahead again
    expect(edgeDrawn(['build', 'graphs'], 1)).toBe(0)
  })
})
