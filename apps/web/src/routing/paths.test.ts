import { describe, expect, it } from 'vitest'

import { registry, structures } from '@graphed/engine'

import {
  CPP_PAGE,
  isCppPage,
  paths,
  pathUnder,
  structureKinds,
  structureOf,
  viewHandle,
  viewOfHandle,
} from './paths'

describe('paths', () => {
  it('knows every structure the engine has (a new one needs its URL here too)', () => {
    expect([...structureKinds]).toEqual(structures.all.map((structure) => structure.kind))
  })

  it('builds every URL', () => {
    expect(paths.home()).toBe('/')
    expect(paths.build('graph')).toBe('/graph/build')
    expect(paths.run('graph')).toBe('/graph/run')
    expect(paths.run('graph', 'bfs')).toBe('/graph/run/bfs')
    expect(paths.learn('graph', 'dfs')).toBe('/graph/learn/dfs')
    expect(paths.learnCpp('tree')).toBe('/tree/learn/cpp')
    expect(paths.learnCpp('tree', 'avl-insert')).toBe('/tree/learn/cpp#avl-insert')
  })

  it('keeps the C++ page’s segment free of algorithms', () => {
    expect(registry.all.map((algorithm) => algorithm.id)).not.toContain(CPP_PAGE)
    expect(isCppPage('/heap/learn/cpp')).toBe(true)
    expect(isCppPage('/union-find/Learn/CPP/')).toBe(true)
    expect(isCppPage('/heap/learn/heapify')).toBe(false)
    expect(isCppPage('/heap/run/cpp')).toBe(false)
  })

  it('reads the view back from a route handle', () => {
    expect(viewOfHandle(viewHandle('run'))).toBe('run')
    expect(viewOfHandle(undefined)).toBeNull()
    expect(viewOfHandle({ other: 1 })).toBeNull()
  })
})

describe('pathUnder', () => {
  it('keeps an address already under the structure, or under none', () => {
    expect(pathUnder('/graph/run/bfs', 'graph')).toBe('/graph/run/bfs')
    expect(pathUnder('/', 'graph')).toBe('/')
  })

  it('keeps the C++ page under another structure', () => {
    expect(pathUnder('/graph/learn/cpp', 'trie')).toBe('/trie/learn/cpp')
    expect(pathUnder('/graph/learn/bfs', 'trie')).toBe('/trie/learn')
  })
})

describe('structureOf', () => {
  it('reads the structure an address is under', () => {
    expect(structureOf('/graph/run/bfs')).toBe('graph')
    expect(structureOf('/graph')).toBe('graph')
    expect(structureOf('/tree/build')).toBe('tree')
    expect(structureOf('/heap/build')).toBe('heap')
    expect(structureOf('/btree/build')).toBe('btree')
    expect(structureOf('/trie/build')).toBe('trie')
    expect(structureOf('/union-find/build')).toBe('union-find')
    expect(structureOf('/Tree/build')).toBe('tree')
    expect(structureOf('/UNION-FIND/run/x')).toBe('union-find')
    expect(structureOf('/skip-list/build')).toBeNull()
    expect(structureOf('/')).toBeNull()
  })
})
