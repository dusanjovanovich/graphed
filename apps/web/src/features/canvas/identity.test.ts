import { describe, expect, it } from 'vitest'

import {
  addWord,
  bstInsert,
  btreeInsert,
  btreeModule,
  heapAppend,
  heapModule,
  huffmanModule,
  segmentTreeModule,
  setSegValue,
  treeModule,
  trieModule,
  unionFindModule,
  unionSets,
  withMerge,
} from '@graphed/engine'
import type { VizGraphData } from '@graphed/viz'

import { btreeToViz } from './btree-adapter'
import { heapToViz } from './heap-adapter'
import { huffmanToViz } from './huffman-adapter'
import { segmentTreeToViz } from './segment-tree-adapter'
import { treeToViz } from './tree-adapter'
import { trieToViz } from './trie-adapter'
import { unionFindToViz } from './union-find-adapter'

// The canvas treats a new graph as an edit of the old one when at least
// half of its nodes are the very same objects, and keeps the zoom. Anything
// less is a new graph, laid out and framed again. This is that rule.
function isSameLineage(prev: VizGraphData, next: VizGraphData): boolean {
  const before = new Set(prev.nodes)
  const kept = next.nodes.filter((n) => before.has(n)).length
  return kept >= next.nodes.length / 2
}

// What every adapter must do, for one structure: draw a preset, apply one
// edit, draw it again.
interface Case<M, V> {
  model: M
  edit: (model: M) => M
  view: (model: M) => V
  elements: (model: M) => readonly string[]
  toViz: (view: V) => VizGraphData
}

function check<M, V>({ model, edit, view, elements, toViz }: Case<M, V>) {
  const a = toViz(view(model))
  const edited = edit(model)
  const b = toViz(view(edited))

  // an edit keeps the graph's lineage
  expect(isSameLineage(a, b)).toBe(true)

  // the same view drawn twice gives the same node objects
  const v = view(edited)
  const first = toViz(v)
  const second = toViz(v)
  expect(second.nodes.length).toBe(first.nodes.length)
  first.nodes.forEach((node, i) => expect(second.nodes[i]).toBe(node))

  // no node is dropped: every element that isn't a link is drawn
  const links = new Set(b.edges.map((e) => e.id))
  const drawn = b.nodes.map((n) => n.id).toSorted()
  expect(drawn).toEqual(
    elements(edited)
      .filter((id) => !links.has(id))
      .toSorted(),
  )
}

describe('canvas adapters keep node objects across an edit', () => {
  it('tree', () => {
    check({
      model: treeModule.presets[0]!.build(),
      edit: (t) => bstInsert(t, 99),
      view: treeModule.view,
      elements: treeModule.elements,
      toViz: treeToViz,
    })
  })

  it('heap', () => {
    check({
      model: heapModule.presets[0]!.build(),
      edit: (h) => heapAppend(h, 99),
      view: heapModule.view,
      elements: heapModule.elements,
      toViz: heapToViz,
    })
  })

  it('btree', () => {
    check({
      model: btreeModule.presets[0]!.build(),
      edit: (t) => btreeInsert(t, 99),
      view: btreeModule.view,
      elements: btreeModule.elements,
      toViz: btreeToViz,
    })
  })

  it('trie', () => {
    check({
      model: trieModule.presets[0]!.build(),
      edit: (t) => addWord(t, 'zebra'),
      view: trieModule.view,
      elements: trieModule.elements,
      toViz: trieToViz,
    })
  })

  it('huffman', () => {
    const model = huffmanModule.presets[0]!.build()
    const [left, right] = huffmanModule.view(model).leaves()
    check({
      model,
      edit: (h) => withMerge(h, left!, right!),
      view: huffmanModule.view,
      elements: huffmanModule.elements,
      toViz: huffmanToViz,
    })
  })

  it('union-find', () => {
    const model = unionFindModule.presets[0]!.build()
    const [a, b] = unionFindModule.view(model).roots()
    check({
      model,
      edit: (u) => unionSets(u, a!, b!),
      view: unionFindModule.view,
      elements: unionFindModule.elements,
      toViz: unionFindToViz,
    })
  })

  it('segment-tree', () => {
    check({
      model: segmentTreeModule.presets[0]!.build(),
      edit: (t) => setSegValue(t, 0, 99),
      view: segmentTreeModule.view,
      // the value cells (v...) are drawn in the strip under the tree, not as nodes
      elements: (t) => segmentTreeModule.elements(t).filter((id) => !id.startsWith('v')),
      toViz: segmentTreeToViz,
    })
  })
})
