import { CircleDot } from 'lucide-react'

import { isNodeId } from '@graphed/engine'
import { ChoiceItems, CommandButton, MenuButton } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { selectGraphView } from '@/store/document'
import { optionChanged } from '@/store/player'

import type { FieldProps } from '../run-parts'

// A node picker: the nodes in label order, as a menu.
export function NodeField({ algorithm, name, label, value }: FieldProps) {
  const view = useAppSelector(selectGraphView)
  const dispatch = useAppDispatch()
  const current = isNodeId(value) && view.has(value) ? view.label(value) : '–'
  // an empty graph has nothing to pick: say so instead of an empty menu
  if (view.nodes().length === 0) {
    return (
      <CommandButton
        icon={CircleDot}
        label={m.run_option({ option: label, value: m.run_noNodes() })}
        showLabel
        disabled
      />
    )
  }
  return (
    <MenuButton
      width="sm"
      trigger={
        <CommandButton
          icon={CircleDot}
          label={m.run_option({ option: label, value: current })}
          showLabel
          menu
        />
      }
    >
      <ChoiceItems
        label={label}
        value={typeof value === 'string' ? value : undefined}
        choices={view.nodes().map((id) => ({ value: id, label: view.label(id) }))}
        onChange={(next) => dispatch(optionChanged({ algorithm, key: name, value: next }))}
      />
    </MenuButton>
  )
}
