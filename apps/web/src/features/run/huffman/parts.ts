import { createHuffmanView } from '@graphed/engine'
import { huffmanNodeLabel, huffmanToViz } from '@/features/canvas'
import { m } from '@/paraglide/messages.js'
import { selectHuffman } from '@/store/huffman'

import type { RunParts } from '../run-parts'
import { treeRunCanvas } from '../tree-run-canvas'

// Huffman's Run parts. The document is its text, so a run's tree isn't
// offered back to Build; an empty text needs Build or an example. The
// codes show in the State tab, as the run's table.
export const huffmanRun: RunParts = {
  texts: {
    openBuild: m.run_openBuildHuffman,
    example: m.run_useExampleHuffman,
    blocked: m.state_blockedHuffman,
  },
  Canvas: treeRunCanvas({
    kind: 'huffman',
    select: selectHuffman,
    toViz: (structure) => huffmanToViz(createHuffmanView(structure)),
    nodeLabel: huffmanNodeLabel,
    label: m.huffmanCanvas_label,
  }),
  widgets: {},
  fixes: {},
}
