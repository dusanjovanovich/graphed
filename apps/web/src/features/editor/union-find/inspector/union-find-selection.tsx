import { Merge, Trash2 } from 'lucide-react'

import { isUfElementId, type UfElementId } from '@graphed/engine'
import { Button, PropertyList, Stack, Text } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { selectUnionFindView, setsJoined } from '@/store/union-find'
import { selectSelection } from '@/store/editor'

import { unionFindCommands as commands } from '../commands'
import { useRunCommand } from '../../use-commands'

function ElementDetails({ id }: { id: UfElementId }) {
  const view = useAppSelector(selectUnionFindView)
  const dispatch = useAppDispatch()
  const run = useRunCommand()
  const root = view.root(id)
  const others = view.roots().filter((r) => r !== root)
  return (
    <Stack gap="3">
      <PropertyList
        items={[
          {
            term: m.unionFindInspector_set(),
            value: view
              .members(root)
              .map((member) => view.label(member))
              .join(', '),
          },
          { term: m.unionFindInspector_root(), value: view.label(root) },
          { term: m.unionFindInspector_rank(), value: view.rank(root) },
        ]}
      />
      {others.length > 0 && (
        <Stack gap="1.5">
          <Text as="p" size="caption" tone="muted">
            {m.unionFindInspector_joinWith()}
          </Text>
          <div className="flex flex-wrap gap-cluster">
            {others.map((other) => (
              <Button
                key={other}
                variant="outline"
                size="sm"
                aria-label={m.unionFindInspector_joinWithSet({ root: view.label(other) })}
                onClick={() => dispatch(setsJoined({ a: id, b: other }))}
              >
                <Merge aria-hidden />
                {view.label(other)}
              </Button>
            ))}
          </div>
        </Stack>
      )}
      {view.children(id).length === 0 && (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => run(commands.removeElement)}
        >
          <Trash2 aria-hidden />
          {m.unionFindCommands_remove()}
        </Button>
      )}
    </Stack>
  )
}

// The selected element, two to join, or how to pick some.
export function UnionFindSelection() {
  const selection = useAppSelector(selectSelection)
  const view = useAppSelector(selectUnionFindView)
  const run = useRunCommand()
  const ids = selection.filter((id): id is UfElementId => isUfElementId(id) && view.has(id))
  if (ids.length === 1) return <ElementDetails id={ids[0]!} />
  if (ids.length === 2)
    return (
      <Stack gap="3">
        <Text as="p">
          {m.unionFindInspector_two({ a: view.label(ids[0]!), b: view.label(ids[1]!) })}
        </Text>
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          disabled={view.root(ids[0]!) === view.root(ids[1]!)}
          onClick={() => run(commands.joinSets)}
        >
          <Merge aria-hidden />
          {m.unionFindCommands_join()}
        </Button>
      </Stack>
    )
  return (
    <Text as="p" tone="muted">
      {m.unionFindInspector_nothingSelected()}
    </Text>
  )
}
