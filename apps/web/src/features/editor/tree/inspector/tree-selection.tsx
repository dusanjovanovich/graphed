import { Trash2 } from 'lucide-react'

import { isTreeNodeId, type NodeColor, type TreeNodeId } from '@graphed/engine'
import { useCommitKeys } from '@graphed/hooks'
import { Button, Field, Input, PropertyList, Stack, Text } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectTreeView } from '@/store/tree'
import { selectSelection } from '@/store/editor'

import { treeCommands as commands } from '../commands'
import { useRunCommand } from '../../use-commands'
import { useKeyDraft } from '../use-key-draft'

// right height minus left, with its sign
const balanceText = (balance: number) =>
  balance > 0 ? `+${balance}` : balance < 0 ? `−${-balance}` : '0'

const colorText = (color: NodeColor | undefined) =>
  color === 'red'
    ? m.treeInspector_red()
    : color === 'black'
      ? m.treeInspector_black()
      : m.treeInspector_none()

function NodeDetails({ id }: { id: TreeNodeId }) {
  const view = useAppSelector(selectTreeView)
  const draft = useKeyDraft(id)
  const onKeyDown = useCommitKeys({ onCommit: draft.commit, onCancel: draft.reset })
  const run = useRunCommand()
  const child = (side: 'left' | 'right') => {
    const at = view.child(id, side)
    return at === null ? m.treeInspector_none() : String(view.key(at))
  }
  return (
    <Stack gap="3">
      <Field label={m.treeInspector_key()} error={draft.error}>
        {(control) => (
          <Input
            {...control}
            className="font-mono"
            value={draft.value}
            onChange={(e) => draft.setValue(e.target.value)}
            onBlur={draft.commit}
            onKeyDown={onKeyDown}
          />
        )}
      </Field>
      <PropertyList
        items={[
          { term: m.treeInspector_left(), value: child('left') },
          { term: m.treeInspector_right(), value: child('right') },
          { term: m.treeInspector_height(), value: view.heightOf(id) },
          { term: m.treeInspector_balance(), value: balanceText(view.balance(id)) },
          { term: m.treeInspector_color(), value: colorText(view.color(id)) },
        ]}
      />
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => run(commands.deleteSubtree)}
      >
        <Trash2 aria-hidden />
        {m.treeCommands_delete()}
      </Button>
    </Stack>
  )
}

// The selected node, or how to pick one.
export function TreeSelection() {
  const selection = useAppSelector(selectSelection)
  const view = useAppSelector(selectTreeView)
  const [only] = selection
  if (selection.length !== 1 || !isTreeNodeId(only) || !view.has(only)) {
    return (
      <Text as="p" tone="muted">
        {m.treeInspector_nothingSelected()}
      </Text>
    )
  }
  // remount when the key changes elsewhere (edited on the canvas)
  return <NodeDetails key={`${only}:${view.key(only)}`} id={only} />
}
