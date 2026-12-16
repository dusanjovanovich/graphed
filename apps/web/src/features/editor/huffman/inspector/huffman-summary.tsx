import { PropertyList } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectHuffmanView } from '@/store/huffman'

import { TextField } from './text-field'

// The text as a whole: the text itself, its length, how many different
// letters, and its size at 8 bits a letter (Run shows what the code saves).
export function HuffmanSummary() {
  const view = useAppSelector(selectHuffmanView)
  return (
    <>
      <TextField />
      <PropertyList
        items={[
          { term: m.huffmanInspector_letters(), value: view.text.length },
          { term: m.huffmanInspector_distinct(), value: view.leaves().length },
          { term: m.huffmanInspector_plain(), value: 8 * view.text.length },
        ]}
      />
    </>
  )
}
