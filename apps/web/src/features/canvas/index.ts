// The canvas feature's public surface: adapters from engine data to viz.
export { isEdgeElement, layoutOrder, toBadges, toVizRole, toVizRoles } from './adapters'
export { useCurrentNode, usePhoneViewport } from './phone-viewport'
export { edgeLabel } from './edge-label'
export { PinItem } from './pin-item'
export { useCanvasMenu, type CanvasMenu } from './use-canvas-menu'
export { SidePane } from './side-pane'
export { treeNodeLabel, treeToViz } from './tree-adapter'
export { heapCellLabel, heapItems, heapNodeLabel, heapToViz } from './heap-adapter'
export { btreeNodeLabel, btreeToViz } from './btree-adapter'
export { trieNodeLabel, trieToViz } from './trie-adapter'
export { huffmanCounts, huffmanNodeLabel, huffmanToViz } from './huffman-adapter'
export { unionFindNodeLabel, unionFindRanks, unionFindToViz } from './union-find-adapter'
export {
  segmentCellLabel,
  segmentItems,
  segmentNodeLabel,
  segmentRanges,
  segmentTreeToViz,
} from './segment-tree-adapter'
export { CanvasWithStrip } from './canvas-with-strip'
