import { NavLink, useNavigate } from 'react-router'
import { BookOpen } from 'lucide-react'

import { algorithmKeys, type AlgorithmCategory, type AnyAlgorithm } from '@graphed/engine'
import { algorithmsFor } from '@/lib/algorithms'
import { ChoiceItems, cn, CommandButton, Heading, MenuButton } from '@graphed/ui'
import { warmNote } from '@/features/note'
import { engineText } from '@/i18n'
import { m } from '@/paraglide/messages.js'
import { CPP_PAGE, paths, type StructureKind } from '@/routing'

type Algorithm = AnyAlgorithm

// the structure's algorithms by category, in picker order
function byCategory(kind: string) {
  const groups = new Map<AlgorithmCategory, Algorithm[]>()
  for (const algorithm of algorithmsFor(kind)) {
    groups.set(algorithm.category, [...(groups.get(algorithm.category) ?? []), algorithm])
  }
  return [...groups]
}

const itemClass = (open: boolean) =>
  cn(
    'relative block px-2 py-1 text-body text-muted-foreground focus-ring transition-colors duration-(--duration-fast) hover:bg-hover hover:text-foreground',
    // the current page: the accent bar, as in the rail
    'before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:bg-indicator before:opacity-0',
    open && 'text-foreground before:opacity-100',
  )

// Every note, grouped by what the algorithm solves, and last the structure
// built in C++; the open page (an algorithm's id, or CPP_PAGE) marked.
export function LearnNav({ kind, current }: { kind: StructureKind; current: string }) {
  return (
    <nav aria-label={m.learn_algorithms()} className="flex flex-col gap-section">
      {byCategory(kind).map(([category, algorithms]) => (
        <section key={category} className="flex flex-col gap-cluster">
          <Heading level={2} eyebrow className="px-2">
            {engineText(algorithmKeys.category({ category }))}
          </Heading>
          <ul className="flex flex-col">
            {algorithms.map((algorithm) => (
              <li key={algorithm.id}>
                <NavLink
                  to={paths.learn(kind, algorithm.id)}
                  aria-current={algorithm.id === current ? 'page' : undefined}
                  onPointerEnter={warmNote(algorithm.id)}
                  onFocus={warmNote(algorithm.id)}
                  className={itemClass(algorithm.id === current)}
                >
                  {engineText(algorithmKeys.short(algorithm))}
                </NavLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {/* the whole structure and its algorithms, in C++ */}
      <ul className="flex flex-col">
        <li>
          <NavLink
            to={paths.learnCpp(kind)}
            aria-current={current === CPP_PAGE ? 'page' : undefined}
            className={itemClass(current === CPP_PAGE)}
          >
            {m.learn_cpp()}
          </NavLink>
        </li>
      </ul>
    </nav>
  )
}

// The same list as a menu, for screens too narrow for the nav column: the
// open page's name, and a way to every other one.
export function LearnMenu({ kind, current }: { kind: StructureKind; current: string }) {
  const navigate = useNavigate()
  const algorithms = algorithmsFor(kind)
  const open = algorithms.find((algorithm) => algorithm.id === current)
  const shown = open
    ? engineText(algorithmKeys.name(open))
    : current === CPP_PAGE
      ? m.learn_cpp()
      : undefined
  return (
    <MenuButton
      width="lg"
      trigger={
        <CommandButton
          icon={BookOpen}
          // the name it shows is part of its name (axe: label-content-name-mismatch)
          label={shown ? m.learn_algorithmsCurrent({ algorithm: shown }) : m.learn_algorithms()}
          text={shown}
          showLabel
          menu
          className="self-start"
        />
      }
    >
      <ChoiceItems
        value={current}
        choices={[
          ...algorithms.map((algorithm) => ({
            value: algorithm.id,
            label: engineText(algorithmKeys.name(algorithm)),
          })),
          { value: CPP_PAGE, label: m.learn_cpp() },
        ]}
        onChange={(id) =>
          void navigate(id === CPP_PAGE ? paths.learnCpp(kind) : paths.learn(kind, id))
        }
      />
    </MenuButton>
  )
}
