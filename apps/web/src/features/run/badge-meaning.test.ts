import { describe, expect, it } from 'vitest'

import { findAlgorithm, loadAllAlgorithms } from '@/lib/algorithms'

import { badgedAlgorithms, badgeMeaning } from './badge-meaning'

describe('what a badge means', () => {
  it('names only algorithms that exist', async () => {
    await loadAllAlgorithms()
    expect(badgedAlgorithms.filter((id) => findAlgorithm(id) === undefined)).toEqual([])
  })

  it('is the algorithm’s own meaning, else its structure’s, else nothing', () => {
    expect(badgeMeaning('bfs', 'graph')).toBe('Edges from the start')
    expect(badgeMeaning('segtree-query', 'segment-tree')).toBe('The indexes it covers')
    expect(badgeMeaning('heapify', 'heap')).toBeUndefined()
  })
})
