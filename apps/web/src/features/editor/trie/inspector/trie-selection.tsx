import { Trash2 } from 'lucide-react'

import { isTrieNodeId, triePrefixOf, type TrieNodeId } from '@graphed/engine'
import { Button, PropertyList, Stack, Text } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectTrieView } from '@/store/trie'
import { selectSelection } from '@/store/editor'

import { trieCommands as commands } from '../commands'
import { useRunCommand } from '../../use-commands'

function NodeDetails({ id }: { id: TrieNodeId }) {
  const view = useAppSelector(selectTrieView)
  const run = useRunCommand()
  const under = view.wordsUnder(id)
  return (
    <Stack gap="3">
      <PropertyList
        items={[
          { term: m.trieInspector_prefix(), value: triePrefixOf(id) || m.trieInspector_empty() },
          {
            term: m.trieInspector_isWord(),
            value: view.isWord(id) ? m.trieInspector_yes() : m.trieInspector_no(),
          },
          {
            term: m.trieInspector_under(),
            value: under.length === 0 ? m.treeInspector_none() : under.join(', '),
          },
        ]}
      />
      {view.isWord(id) && (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => run(commands.removeWord)}
        >
          <Trash2 aria-hidden />
          {m.trieCommands_remove()}
        </Button>
      )}
    </Stack>
  )
}

// The selected node, or how to pick one.
export function TrieSelection() {
  const selection = useAppSelector(selectSelection)
  const view = useAppSelector(selectTrieView)
  const [only] = selection
  if (selection.length !== 1 || !isTrieNodeId(only) || !view.has(only)) {
    return (
      <Text as="p" tone="muted">
        {m.trieInspector_nothingSelected()}
      </Text>
    )
  }
  return <NodeDetails id={only} />
}
