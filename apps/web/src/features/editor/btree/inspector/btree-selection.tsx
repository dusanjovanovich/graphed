import { Trash2 } from 'lucide-react'

import { isBtreeNodeId, type BtreeNodeId } from '@graphed/engine'
import { Button, PropertyList, Stack, Text } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { keysDeleted, selectBtreeView } from '@/store/btree'
import { selectSelection } from '@/store/editor'

function NodeDetails({ id }: { id: BtreeNodeId }) {
  const view = useAppSelector(selectBtreeView)
  const dispatch = useAppDispatch()
  const keys = view.keys(id)
  return (
    <Stack gap="3">
      <PropertyList
        items={[
          { term: m.btreeInspector_keys(), value: keys.join(' · ') },
          { term: m.btreeInspector_depth(), value: view.depth(id) },
          { term: m.btreeInspector_children(), value: view.children(id).length },
        ]}
      />
      <Text as="p" size="caption" tone="muted">
        {m.btreeInspector_deleteHint()}
      </Text>
      <div className="flex flex-wrap gap-cluster">
        {keys.map((key) => (
          <Button
            key={key}
            variant="outline"
            size="sm"
            className="font-mono"
            aria-label={m.btreeInspector_deleteKey({ key })}
            onClick={() => dispatch(keysDeleted([key]))}
          >
            <Trash2 aria-hidden />
            {key}
          </Button>
        ))}
      </div>
    </Stack>
  )
}

// The selected node, or how to pick one.
export function BtreeSelection() {
  const selection = useAppSelector(selectSelection)
  const view = useAppSelector(selectBtreeView)
  const [only] = selection
  if (selection.length !== 1 || !isBtreeNodeId(only) || !view.has(only)) {
    return (
      <Text as="p" tone="muted">
        {m.btreeInspector_nothingSelected()}
      </Text>
    )
  }
  return <NodeDetails id={only} />
}
