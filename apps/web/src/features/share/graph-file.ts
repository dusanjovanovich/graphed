import { readFile } from './file-format'
import { decodeGraph } from './graph-payload'

// A Graphed file holding a graph, as the graph's Import reads it: the
// graph and its layout, or null for anything else (another structure's
// file, a damaged one). Only the graph's checks load with Import, not
// every structure's.
export function graphFromFile(text: string) {
  const file = readFile(text)
  return file?.['k'] === 'graph' ? decodeGraph(file['d']) : null
}
