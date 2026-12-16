import { trieLinkOf, triePrefixOf, TRIE_ROOT, type TrieView } from '@graphed/engine'
import type { VizGraphData, VizTone } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'
import { nodeCache } from './node-cache'

type VizNode = VizGraphData['nodes'][number]

// One viz node per prefix and mark, kept across versions of the trie, so
// the canvas sees a new word as nodes appearing, not a new trie to frame.
// It uses the shared node cache.
const cached = nodeCache()
function vizNode(view: TrieView, id: ReturnType<TrieView['nodes']>[number]): VizNode {
  const word = view.isWord(id)
  return cached(`${id} ${word}`, () => {
    const tone: VizTone | undefined = word ? 'word' : undefined
    return { id, label: view.letter(id), name: triePrefixOf(id), tone }
  })
}

// A trie as viz draws it: a node per prefix showing its last letter (the
// root shows none), named by the whole prefix, ringed where a word ends,
// in level order with children by letter.
export function trieToViz(view: TrieView): VizGraphData {
  const nodes = view.nodes()
  return {
    directed: false,
    nodes: nodes.map((id) => vizNode(view, id)),
    edges: nodes
      .filter((id) => id !== TRIE_ROOT)
      .map((id) => ({ id: trieLinkOf(id), source: view.parent(id)!, target: id })),
  }
}

// a node's accessible name: its prefix (the root has none), and whether
// a word ends there
export function trieNodeLabel(prefix: string, _degree: number, tone: VizTone | undefined) {
  if (prefix === '') return m.trieCanvas_root()
  return tone === 'word' ? m.trieCanvas_word({ prefix }) : m.trieCanvas_node({ prefix })
}
