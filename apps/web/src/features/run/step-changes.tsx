import type { AuxChange, ElementChanges, StepDiff } from '@graphed/engine'
import { Heading, Stack, Text } from '@graphed/ui'
import { isEdgeElement } from '@/features/canvas'
import { engineText } from '@/i18n'
import { m } from '@/paraglide/messages.js'

import { roleName } from './role-names'

type Name = (id: string) => string

// A union-find group is its members joined by "+" (`n1+n3`).
const groupName = (item: string, name: Name) => `{${item.split('+').map(name).join(', ')}}`
const itemName = (item: string, name: Name) =>
  item.includes('+') ? groupName(item, name) : name(item)

// What entered or left one structure. Two groups becoming one is a merge.
function auxLines(change: AuxChange, name: Name): string[] {
  const structure = engineText(change.label)
  const list = (items: readonly string[]) => items.map((item) => itemName(item, name)).join(', ')
  const [merged] = change.added
  if (change.added.length === 1 && merged?.includes('+') && change.removed.length > 1) {
    const groups = change.removed.map((item) => groupName(item, name)).join(', ')
    return [m.state_merged({ structure, groups, into: groupName(merged, name) })]
  }
  return [
    ...(change.added.length > 0 ? [m.state_entered({ structure, items: list(change.added) })] : []),
    ...(change.removed.length > 0
      ? [m.state_left({ structure, items: list(change.removed) })]
      : []),
  ]
}

// The nodes a step added to or removed from the structure (a key that
// went in or out); their branches come and go with them.
function structureLines(changes: ElementChanges | null | undefined, name: Name): string[] {
  const nodes = (ids: readonly string[]) =>
    ids
      .filter((id) => !isEdgeElement(id))
      .map(name)
      .join(', ')
  const added = nodes(changes?.added ?? [])
  const removed = nodes(changes?.removed ?? [])
  return [
    ...(added ? [m.state_added({ items: added })] : []),
    ...(removed ? [m.state_removed({ items: removed })] : []),
  ]
}

// how many lines the list shows before it counts the rest
const MAX_LINES = 4

// What changed since the previous step, in words, the most telling first:
// what came or went, what entered or left each structure, badges whose
// value changed (a distance that dropped), then roles. An element going
// back to its plain look is left out: a step that clears the last one's
// marks would fill the list with it, and it is said once instead. A badge's
// first value comes with a role change already, so only changes of a shown
// value are listed. Tables are left out; their changed values are bold in
// the panel. Four lines at most, with a count of the rest.
export function StepChanges({
  diff,
  changes,
  name,
  index,
}: {
  diff: StepDiff
  changes?: ElementChanges | null | undefined
  name: Name
  index: number
}) {
  // what the step removed is said once, not again as its roles clearing
  const removed = new Set(changes?.removed)
  const roles = diff.roles.filter((change) => !removed.has(change.id))
  const lines = [
    ...structureLines(changes, name),
    ...diff.aux.flatMap((change) =>
      change.added.some((item) => item.includes('=')) ? [] : auxLines(change, name),
    ),
    ...diff.annotations.flatMap((change) =>
      change.from !== undefined && change.to !== undefined
        ? [m.state_badge({ element: name(change.id), from: change.from, to: change.to })]
        : [],
    ),
    ...roles
      .filter((change) => change.to !== undefined)
      .map((change) =>
        m.state_role({
          element: name(change.id),
          from: roleName(change.from, isEdgeElement(change.id)),
          to: roleName(change.to, isEdgeElement(change.id)),
        }),
      ),
  ]
  const shown = lines.slice(0, MAX_LINES)
  const more = lines.length - shown.length
  // nothing to list, but marks went: say that, not "nothing changed"
  const cleared = lines.length === 0 && roles.length > 0
  return (
    <Stack as="section" gap="1.5" aria-label={m.state_changed()}>
      <Heading level={3} eyebrow index={index}>
        {m.state_changed()}
      </Heading>
      {lines.length === 0 ? (
        <Text size="caption" tone="muted">
          {cleared ? m.state_cleared() : m.state_unchanged()}
        </Text>
      ) : (
        <Stack as="ul" gap="0.5">
          {shown.map((line) => (
            <li key={line}>
              <Text size="caption">{line}</Text>
            </li>
          ))}
          {more > 0 && (
            <li>
              <Text size="caption" tone="muted">
                {m.state_more({ count: more })}
              </Text>
            </li>
          )}
        </Stack>
      )}
    </Stack>
  )
}
