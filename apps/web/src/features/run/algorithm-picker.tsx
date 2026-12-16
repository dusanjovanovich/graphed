import { TriangleAlert, Workflow } from 'lucide-react'
import { useNavigate } from 'react-router'

import { ChoiceItems, CommandButton, DropdownMenuSeparator, MenuButton } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { paths, useActiveStructure, useAlgorithm } from '@/routing'
import { useAppSelector } from '@/store'
import { selectLoadedDocument } from '@/store/document'

import { algorithmGroups } from './algorithm-options'

// The algorithm, which lives in the URL (so back and forward switch it
// too): one menu, grouped by what each algorithm solves. Each entry says
// what it does and what it costs, or why it can't run on this structure.
export function AlgorithmPicker() {
  const algorithm = useAlgorithm()
  const navigate = useNavigate()
  const kind = useActiveStructure()
  // the structure itself, which keeps its identity between renders (the
  // loaded document around it is a new object each time)
  const structure = useAppSelector((s) => selectLoadedDocument(s, kind).structure)
  const groups = algorithmGroups(kind, structure)
  const label = m.commands_algorithm()
  const current = groups.flatMap((g) => g.algorithms).find((a) => a.value === algorithm.id)
  const choose = (next: string) => void navigate(paths.run(kind, next))
  return (
    <MenuButton
      width="xl"
      trigger={
        <CommandButton
          icon={Workflow}
          label={m.run_option({ option: label, value: current?.label ?? algorithm.id })}
          showLabel
          menu
        />
      }
    >
      {groups.map((group, index) => (
        <div key={group.category}>
          {index > 0 && <DropdownMenuSeparator />}
          <ChoiceItems
            label={group.label}
            value={
              group.algorithms.some((a) => a.value === algorithm.id) ? algorithm.id : undefined
            }
            choices={group.algorithms.map((a) => ({
              value: a.value,
              label: a.title,
              hint: a.blocked ? (
                <>
                  <TriangleAlert aria-hidden />
                  {a.blocked}
                </>
              ) : (
                a.hint
              ),
              aside: a.time,
            }))}
            onChange={choose}
          />
        </div>
      ))}
    </MenuButton>
  )
}
