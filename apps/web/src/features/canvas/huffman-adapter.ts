import { huffmanLetterOf, huffmanLinkOf, isHuffmanLeafId, type HuffmanView } from '@graphed/engine'
import type { VizGraphData } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'
import { nodeCache } from './node-cache'

// Viz nodes kept across versions of the forest, so a merge reads as the
// same nodes moving.
const vizNode = nodeCache()

// a letter as the canvas shows it: a space as ␣
const shown = (letter: string) => (letter === ' ' ? '␣' : letter)

// A Huffman forest as viz draws it: leaves labelled by letter, merged
// nodes left blank (their count is a badge, as every node's is), each
// named by the letters under it; each link
// carries its bit (0 to the left child, 1 to the right), and the trees
// stand side by side, roots in the queue's order.
export function huffmanToViz(view: HuffmanView): VizGraphData {
  const nodes = view.nodes()
  return {
    directed: false,
    arity: 2,
    nodes: nodes.map((id) => {
      const label = isHuffmanLeafId(id) ? shown(huffmanLetterOf(id)) : ''
      const name = view.label(id)
      return vizNode(`${id} ${label} ${name}`, () => ({ id, label, name }))
    }),
    edges: nodes.flatMap((id) => {
      const parent = view.parent(id)
      return parent === null
        ? []
        : [
            {
              id: huffmanLinkOf(id),
              source: parent,
              target: id,
              slot: view.bit(id) === '0' ? 0 : 1,
              label: view.bit(id),
            },
          ]
    }),
  }
}

// each leaf's count, as a badge (Build, where no step annotates them)
export const huffmanCounts = (view: HuffmanView): Readonly<Record<string, string>> =>
  Object.fromEntries(view.leaves().map((leaf) => [leaf, String(view.count(leaf))]))

// a node's accessible name: the letters under it
export const huffmanNodeLabel = (letters: string) => m.huffmanCanvas_node({ letters })
