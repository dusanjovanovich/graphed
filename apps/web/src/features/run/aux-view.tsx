import type { ReactNode } from 'react'

import { type AuxChange, type AuxView, type ListView, type Step } from '@graphed/engine'
import { AuxGroups, AuxList, AuxPanel, AuxRows, type VizAuxItem } from '@graphed/viz'
import { toVizRole, isEdgeElement } from '@/features/canvas'
import { engineText } from '@/i18n'
import { m } from '@/paraglide/messages.js'

export interface AuxContext {
  step: Step
  name: (id: string) => string
  // what changed in this structure since the previous step
  change: AuxChange | undefined
}

const labels = () => ({ empty: m.aux_empty(), added: m.aux_added() })

function itemOf(id: string, { step, name, change }: AuxContext): VizAuxItem {
  return {
    id,
    label: name(id),
    role: toVizRole(step.roles[id]),
    element: isEdgeElement(id) ? 'edge' : 'node',
    added: change?.added.includes(id) ?? false,
  }
}

// queues, stacks and sets share one view type, so this narrows by kind
type Renderer<K extends AuxView['kind']> = (
  view: AuxView & { kind: K },
  ctx: AuxContext,
) => ReactNode

const list = (view: ListView, ctx: AuxContext) => (
  <AuxList
    label={engineText(view.label)}
    labels={labels()}
    items={view.items.map((id) => itemOf(id, ctx))}
  />
)

// One renderer per aux kind; a new kind fails to compile here until it has one.
const renderers: { [K in AuxView['kind']]: Renderer<K> } = {
  queue: list,
  stack: list,
  set: list,
  pq: (view, ctx) => (
    <AuxRows
      columns={[m.aux_element(), m.aux_priority()]}
      labels={labels()}
      rows={view.items.map((entry) => ({
        item: itemOf(entry.item, ctx),
        value: String(entry.priority),
      }))}
    />
  ),
  table: (view, ctx) => (
    <AuxRows
      columns={[m.aux_element(), m.aux_value()]}
      labels={labels()}
      rows={view.rows.map((row) => ({
        item: { ...itemOf(row.key, ctx), added: false },
        value: row.value,
        changed: ctx.change?.added.includes(`${row.key}=${row.value}`) ?? false,
      }))}
    />
  ),
  // a diff item is a whole group (`n1+n3`), so a merge shows as a new group
  'union-find': (view, ctx) => (
    <AuxGroups
      label={engineText(view.label)}
      labels={labels()}
      groups={view.groups.map((group) => {
        const id = group.join('+')
        return {
          id,
          added: ctx.change?.added.includes(id) ?? false,
          items: group.map((member) => ({ ...itemOf(member, ctx), added: false })),
        }
      })}
    />
  ),
}

const notes: Partial<Record<AuxView['kind'], () => string>> = {
  queue: m.aux_noteQueue,
  stack: m.aux_noteStack,
  pq: m.aux_notePq,
}

// Kinds whose diff items are element ids, so "left" can name them.
const holdsElements = (view: AuxView) => view.kind !== 'table' && view.kind !== 'union-find'

export function AuxViewPanel({
  view,
  ctx,
  index,
}: {
  view: AuxView
  ctx: AuxContext
  // its place in the State tab, shown before its title
  index: number
}) {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- renderers[kind] takes that kind's view; TS can't correlate the two
  const render = renderers[view.kind] as Renderer<AuxView['kind']>
  const holds = holdsElements(view)
  const removed = holds ? (ctx.change?.removed ?? []) : []
  return (
    <AuxPanel
      title={engineText(view.label)}
      index={index}
      note={notes[view.kind]?.()}
      footer={
        removed.length > 0 ? m.aux_left({ items: removed.map(ctx.name).join(', ') }) : undefined
      }
      // items leave these step by step: keep the line, so the panel's
      // height holds (a set only grows)
      reserveFooter={view.kind === 'queue' || view.kind === 'stack' || view.kind === 'pq'}
    >
      {render(view, ctx)}
    </AuxPanel>
  )
}
