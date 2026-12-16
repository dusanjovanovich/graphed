import { huffmanLetterOf, isHuffmanLeafId } from '@graphed/engine'
import { PropertyList, Text } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectHuffmanView } from '@/store/huffman'
import { selectSelection } from '@/store/editor'

// The selected letter: how often it occurs, and its share of the text.
export function HuffmanSelection() {
  const selection = useAppSelector(selectSelection)
  const view = useAppSelector(selectHuffmanView)
  const [only] = selection
  if (selection.length !== 1 || !isHuffmanLeafId(only) || !view.has(only)) {
    return (
      <Text as="p" tone="muted">
        {m.huffmanInspector_nothingSelected()}
      </Text>
    )
  }
  const letter = huffmanLetterOf(only)
  const count = view.count(only)
  return (
    <PropertyList
      items={[
        { term: m.huffmanInspector_letter(), value: letter === ' ' ? '␣' : letter },
        { term: m.huffmanInspector_count(), value: count },
        {
          term: m.huffmanInspector_share(),
          value: `${Math.round((100 * count) / view.text.length)} %`,
        },
      ]}
    />
  )
}
