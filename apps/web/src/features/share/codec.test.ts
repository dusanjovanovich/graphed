import fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { graphOf, randomGraph, type Graph } from '@graphed/engine'
import {
  arbGraphCase,
  btreeKit,
  heapKit,
  huffmanKit,
  segmentTreeKit,
  treeKit,
  trieKit,
  unionFindKit,
} from '@graphed/engine/testing'

import { decodeShare, encodeShare, MAX_LINK_HASH } from './codec'
import type { Shared } from './payload'

const positionsOf = ({ graph }: { graph: Graph }) =>
  new Map(graph.nodes.map((n, i) => [n.id, { x: i * 40.4, y: -i * 10.6 }]))

// a graph as shared, with made-up positions
const sharing = (graph: Graph, more: Partial<Shared> = {}): Shared => ({
  document: { kind: 'graph', structure: graph },
  positions: positionsOf({ graph }),
  ...more,
})

const decoded = async (hash: string) => {
  const result = await decodeShare(hash)
  if (!result.ok) throw new Error(`Expected a link, got ${result.reason}`)
  return result.shared
}

const reason = async (hash: string) => {
  const result = await decodeShare(hash)
  return result.ok ? 'ok' : result.reason
}

describe('share links', () => {
  it('round-trip the graph, rounded positions and the run', async () => {
    const graph = graphOf('A-B:4 B-C:2.5 C-C:1 D', { directed: true })
    const hash = await encodeShare(
      sharing(graph, {
        run: { algorithm: 'dijkstra', options: { start: 'n2', flag: true, n: 3 }, step: 7 },
      }),
    )
    expect(hash).toMatch(/^v2\.[\w-]+$/)
    const shared = await decoded(hash)
    expect(shared.document.structure).toEqual(graph)
    expect([...shared.positions.values()]).toEqual([
      { x: 0, y: 0 },
      { x: 40, y: -11 },
      { x: 81, y: -21 },
      { x: 121, y: -32 },
    ])
    expect(shared.run).toEqual({
      algorithm: 'dijkstra',
      options: { start: 'n2', flag: true, n: 3 },
      step: 7,
    })
  })

  it('round-trip every graph', async () => {
    await fc.assert(
      fc.asyncProperty(arbGraphCase, async ({ graph }) => {
        const shared = await decoded(await encodeShare(sharing(graph)))
        expect(shared.document.structure).toEqual(graph)
        expect(shared.run).toBeUndefined()
      }),
      { numRuns: 50 },
    )
  })

  it('give a reason for every damaged link, without throwing', async () => {
    const graph = graphOf('A-B')
    const good = await encodeShare(sharing(graph))
    expect(await reason(good.replace('v2.', 'v9.'))).toBe('version')
    expect(await reason('v2.')).toBe('corrupt')
    expect(await reason('v2.@@@')).toBe('corrupt')
    expect(await reason(good.slice(0, -6))).toBe('corrupt')
    expect(await reason(`v2.${'A'.repeat(70_000)}`)).toBe('tooLarge')
    // valid compression, wrong content
    expect(await reason(await wrap({ hello: 1 }))).toBe('invalid')
    const badGraph = await wrap({
      k: 'graph',
      d: { d: false, w: false, n: [['n1', 'A', 0, 0]], e: [['e1', 'n1', 'n9']] },
    })
    expect(await reason(badGraph)).toBe('invalid')
    expect(await reason(await wrap('x'.repeat(2_000_000)))).toBe('tooLarge')
    const g = { d: false, w: false, n: [['n1', 'A', 0, 0]], e: [] }
    const shapes = [
      null,
      { k: 'graph', d: { ...g, d: 'no' } },
      { k: 'graph', d: { ...g, n: [['n1', 'A', 0]] } },
      { k: 'graph', d: { ...g, n: [['n1', 'A', 0, Number.NaN]] } },
      { k: 'graph', d: { ...g, e: [['e1', 'n1', 'n1', 'heavy']] } },
      { k: 'graph', d: g, r: { a: 'BFS', o: {}, s: 0 } },
      { k: 'graph', d: g, r: { a: 'bfs', o: { start: { el: 'n1' } }, s: 0 } },
      { k: 'graph', d: g, r: { a: 'bfs', o: {}, s: -1 } },
      { k: 'graph', d: g, r: { a: 'bfs', o: {}, s: 1.5 } },
    ]
    const reasons = await Promise.all(shapes.map(async (shape) => reason(await wrap(shape))))
    expect(reasons).toEqual(shapes.map(() => 'invalid'))
    expect(
      await reason(await wrap({ k: 'graph', d: g, r: { a: 'bfs', o: { start: 'n1' }, s: 2 } })),
    ).toBe('ok')
  })

  it("read the kind from a link, and refuse a kind they don't know", async () => {
    const g = { d: false, w: false, n: [['n1', 'A', 0, 0]], e: [] }
    expect(await reason(await wrap({ k: 'graph', d: g }))).toBe('ok')
    expect(await reason(await wrap({ k: 'heap', d: g }))).toBe('invalid')
    expect(await reason(await wrap({ d: g }))).toBe('invalid')
  })

  it('never throw on any hash, and open only graphs within the limits', async () => {
    const hash = fc.oneof(
      fc.string({ maxLength: 300 }),
      fc
        .string({ unit: fc.constantFrom(...'ABCxyz019-_'.split('')), maxLength: 300 })
        .map((t) => `v2.${t}`),
    )
    await fc.assert(
      fc.asyncProperty(hash, async (text) => {
        const result = await decodeShare(text)
        expect(typeof result.ok).toBe('boolean')
      }),
      { numRuns: 200 },
    )
    const many = {
      k: 'graph',
      d: {
        d: false,
        w: false,
        n: Array.from({ length: 5000 }, (_, i) => [`n${i + 1}`, `L${i}`, 0, 0]),
        e: [],
      },
    }
    const long = {
      k: 'graph',
      d: { d: false, w: false, n: [['n1', 'x'.repeat(1000), 0, 0]], e: [] },
    }
    const heavy = {
      k: 'graph',
      d: { d: false, w: true, n: [['n1', 'A', 0, 0]], e: [['e1', 'n1', 'n1', 1e9]] },
    }
    const results = await Promise.all(
      [many, long, heavy].map(async (payload) => decodeShare(await wrap(payload))),
    )
    expect(results).toEqual([many, long, heavy].map(() => ({ ok: false, reason: 'invalid' })))
  })

  it('rejects a node position far outside the canvas', async () => {
    const at = (x: number, y: number) => ({
      k: 'graph',
      d: { d: false, w: false, n: [['n1', 'A', x, y]], e: [] },
    })
    expect(await reason(await wrap(at(1e300, 0)))).toBe('invalid')
    expect(await reason(await wrap(at(0, -100_001)))).toBe('invalid')
    expect((await decodeShare(await wrap(at(100_000, -100_000)))).ok).toBe(true)
  })

  it('round-trip every tree, with its run', async () => {
    await fc.assert(
      fc.asyncProperty(treeKit.arbitrary, async (tree) => {
        const shared = await decoded(
          await encodeShare({
            document: { kind: 'tree', structure: tree },
            positions: new Map(),
            run: { algorithm: 'bst-insert', options: { keys: '5 3' }, step: 2 },
          }),
        )
        expect(shared.document).toEqual({ kind: 'tree', structure: tree })
        expect(shared.run).toEqual({ algorithm: 'bst-insert', options: { keys: '5 3' }, step: 2 })
      }),
      { numRuns: 40 },
    )
  })

  it('round-trip every heap, its order and arity, with its run', async () => {
    await fc.assert(
      fc.asyncProperty(heapKit.arbitrary, async (heap) => {
        const shared = await decoded(
          await encodeShare({
            document: { kind: 'heap', structure: heap },
            positions: new Map(),
            run: { algorithm: 'heap-extract', options: { count: 2 }, step: 1 },
          }),
        )
        expect(shared.document).toEqual({ kind: 'heap', structure: heap })
      }),
      { numRuns: 40 },
    )
    expect(await reason(await wrap({ k: 'heap', d: { o: 'min', d: 5, i: [] } }))).toBe('invalid')
  })

  it('round-trip every B-tree and its order, with its run', async () => {
    await fc.assert(
      fc.asyncProperty(btreeKit.arbitrary, async (tree) => {
        const shared = await decoded(
          await encodeShare({
            document: { kind: 'btree', structure: tree },
            positions: new Map(),
            run: { algorithm: 'btree-insert', options: { keys: '5 3' }, step: 1 },
          }),
        )
        expect(shared.document).toEqual({ kind: 'btree', structure: tree })
      }),
      { numRuns: 40 },
    )
  })

  it('round-trip every trie and Huffman text, and refuse words out of order', async () => {
    await fc.assert(
      fc.asyncProperty(trieKit.arbitrary, async (trie) => {
        const shared = await decoded(
          await encodeShare({ document: { kind: 'trie', structure: trie }, positions: new Map() }),
        )
        expect(shared.document).toEqual({ kind: 'trie', structure: trie })
      }),
      { numRuns: 30 },
    )
    await fc.assert(
      fc.asyncProperty(huffmanKit.arbitrary, async (model) => {
        const shared = await decoded(
          await encodeShare({
            document: { kind: 'huffman', structure: model },
            positions: new Map(),
          }),
        )
        // a link carries the text; Run builds the tree again
        expect(shared.document).toEqual({
          kind: 'huffman',
          structure: { kind: 'huffman', text: model.text },
        })
      }),
      { numRuns: 30 },
    )
    expect(await reason(await wrap({ k: 'trie', d: { w: ['to', 'tea'] } }))).toBe('invalid')
    expect(await reason(await wrap({ k: 'huffman', d: { t: 'Hi!' } }))).toBe('invalid')
  })

  it('round-trip every forest and segment tree, and refuse a broken forest', async () => {
    await fc.assert(
      fc.asyncProperty(unionFindKit.arbitrary, async (uf) => {
        const shared = await decoded(
          await encodeShare({
            document: { kind: 'union-find', structure: uf },
            positions: new Map(),
          }),
        )
        expect(shared.document).toEqual({ kind: 'union-find', structure: uf })
      }),
      { numRuns: 30 },
    )
    await fc.assert(
      fc.asyncProperty(segmentTreeKit.arbitrary, async (tree) => {
        const shared = await decoded(
          await encodeShare({
            document: { kind: 'segment-tree', structure: tree },
            positions: new Map(),
          }),
        )
        expect(shared.document).toEqual({ kind: 'segment-tree', structure: tree })
      }),
      { numRuns: 30 },
    )
    // a child ranked no lower than its parent
    const broken = {
      e: [
        ['u1', 'A'],
        ['u2', 'B'],
      ],
      p: [['u1', 'u2']],
      r: [],
    }
    expect(await reason(await wrap({ k: 'union-find', d: broken }))).toBe('invalid')
    expect(await reason(await wrap({ k: 'segment-tree', d: { a: 'avg', v: [1] } }))).toBe('invalid')
  })

  it('refuse a B-tree that breaks its rules, even by the one key a step may', async () => {
    // order 3: a node holds at most two keys
    const overfull = { o: 3, r: 'bn1', n: [['bn1', [1, 2, 3], []]] }
    expect(await reason(await wrap({ k: 'btree', d: overfull }))).toBe('invalid')
    const unordered = { o: 3, r: 'bn1', n: [['bn1', [2, 1], []]] }
    expect(await reason(await wrap({ k: 'btree', d: unordered }))).toBe('invalid')
    expect(await reason(await wrap({ k: 'btree', d: { o: 3, r: null, n: [] } }))).toBe('ok')
  })

  it('refuse a tree that is not one tree', async () => {
    const twoParents = {
      r: 't1',
      n: [
        ['t1', 1, 't2', 't2'],
        ['t2', 2, null, null],
      ],
    }
    expect(await reason(await wrap({ k: 'tree', d: twoParents }))).toBe('invalid')
    expect(await reason(await wrap({ k: 'tree', d: { r: null, n: [] } }))).toBe('ok')
  })

  it('fit a 50-node graph within the link limit', async () => {
    const graph = randomGraph(7, { nodes: 50, density: 0.08, weighted: true })
    const hash = await encodeShare(sharing(graph))
    expect(hash.length).toBeLessThan(MAX_LINK_HASH)
  })
})

// any JSON value, compressed like a link
async function wrap(value: unknown, version = 'v2'): Promise<string> {
  const stream = new Blob([JSON.stringify(value)])
    .stream()
    .pipeThrough(new CompressionStream('deflate-raw'))
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return `${version}.${btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}`
}
