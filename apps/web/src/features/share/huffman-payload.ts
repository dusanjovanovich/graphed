import { huffmanSchema, type Huffman } from '@graphed/engine'

import { isString } from './checks'

// A Huffman document in a link: its text. Run builds the tree again.
export interface HuffmanData {
  t: string
}

const isHuffmanData = (data: unknown): data is HuffmanData =>
  typeof data === 'object' && data !== null && 't' in data && isString(data.t)

export const encodeHuffman = (model: Huffman): HuffmanData => ({ t: model.text })

// Checks the shape, then the text (letters a–z and spaces, up to 60).
// null when either fails.
export function decodeHuffman(data: unknown): Huffman | null {
  if (!isHuffmanData(data)) return null
  const model = huffmanSchema.safeParse({ kind: 'huffman', text: data.t })
  return model.success ? model.data : null
}
