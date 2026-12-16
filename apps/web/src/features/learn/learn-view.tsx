import { useEffect, useRef, type RefObject } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight, FileCode } from 'lucide-react'
import { useKeptScroll, useMediaQuery, useScrollSpy } from '@graphed/hooks'

import { algorithmKeys } from '@graphed/engine'
import { algorithmsFor } from '@/lib/algorithms'
import { Button, Heading } from '@graphed/ui'
import { CodeView } from '@/features/code'
import { NoteBody, noteComponents, warmNote } from '@/features/note'
import { engineText, useLocale } from '@/i18n'
import { m } from '@/paraglide/messages.js'
import {
  paths,
  useActiveStructure,
  useAlgorithm,
  useRouteMeta,
  type StructureKind,
} from '@/routing'

import { LearnShell } from './learn-shell'
import { PageToc } from './page-toc'
import { RunCard } from './run-card'

// The Learn route, laid out like documentation: the algorithms down the
// left, the note in the middle at reading size, then its code; on wide
// screens "On this page" and a way to run it on the right. The note loads
// on its own; a failed load says so.
export function LearnView() {
  const algorithm = useAlgorithm()
  const locale = useLocale()
  const kind = useActiveStructure()
  const name = engineText(algorithmKeys.name(algorithm))
  useRouteMeta({
    title: m.meta_learn({ algorithm: name }),
    description: m.meta_learnDescription({ algorithm: name }),
  })
  const scroller = useRef<HTMLDivElement>(null)
  // the right column shows from xl (80rem), as the grid below says
  const wide = useMediaQuery('(min-width: 80rem)', true)
  // a language switch remounts the view: the reader stays where they were
  useKeptScroll(`learn:${kind}:${algorithm.id}`, scroller)
  useTopOnNewNote(scroller, algorithm.id)
  // the note's sections, read from the page once it has rendered
  const toc = useScrollSpy(scroller, 'article h2', { key: `${algorithm.id}.${locale}` })
  return (
    <LearnShell
      scroller={scroller}
      kind={kind}
      current={algorithm.id}
      aside={
        <>
          {/* the card first: the list below it fills in once the note has
              rendered, and nothing under it moves when it does */}
          {wide && <RunCard algorithm={algorithm} />}
          <PageToc entries={toc.sections} active={toc.active} />
        </>
      }
    >
      <Heading level={1} size="heading">
        {name}
      </Heading>
      <NoteBody algorithm={algorithm.id} components={noteComponents} placeholder="min-h-96" />
      <Heading level={2} size="title">
        {m.learn_code()}
      </Heading>
      <div className="-mx-3">
        <CodeView algorithm={algorithm} className="text-body" />
      </div>
      {/* the algorithm in the structure's whole implementation */}
      <Button asChild size="sm" variant="outline" className="-mt-4 self-start">
        <Link to={paths.learnCpp(kind, algorithm.id)}>
          <FileCode aria-hidden />
          {m.learn_fullCpp()}
        </Link>
      </Button>
      {/* where the right column doesn't fit, the run card follows the code
          (one card in the page either way: it has its own heading id) */}
      {!wide && (
        <div className="max-w-read">
          <RunCard algorithm={algorithm} />
        </div>
      )}
      <Neighbours kind={kind} current={algorithm.id} />
    </LearnShell>
  )
}

// The previous and next notes, in the order the nav lists them.
function Neighbours({ kind, current }: { kind: StructureKind; current: string }) {
  const all = algorithmsFor(kind)
  const at = all.findIndex((algorithm) => algorithm.id === current)
  const links = [
    { algorithm: all[at - 1], label: m.learn_previous(), icon: ArrowLeft, end: false },
    { algorithm: all[at + 1], label: m.learn_next(), icon: ArrowRight, end: true },
  ]
  return (
    <nav
      aria-label={m.learn_neighbours()}
      className="grid max-w-read grid-cols-2 gap-gutter border-t border-border-subtle pt-section"
    >
      {links.map(({ algorithm, label, icon: Icon, end }) =>
        algorithm ? (
          <Link
            key={label}
            to={paths.learn(kind, algorithm.id)}
            onPointerEnter={warmNote(algorithm.id)}
            onFocus={warmNote(algorithm.id)}
            className={`flex flex-col gap-1 border border-border-subtle p-3 focus-ring transition-colors duration-(--duration-fast) hover:bg-hover ${end ? 'col-start-2 items-end text-right' : ''}`}
          >
            <span className="flex items-center gap-1 text-caption text-muted-foreground">
              {!end && <Icon aria-hidden className="size-3.5" />}
              {label}
              {end && <Icon aria-hidden className="size-3.5" />}
            </span>
            <span className="text-body font-medium">
              {engineText(algorithmKeys.name(algorithm))}
            </span>
          </Link>
        ) : null,
      )}
    </nav>
  )
}

// Another note starts at its top (the view is reused, so its scroll would
// stay where the last note left it); coming back to the same note doesn't.
function useTopOnNewNote(scroller: RefObject<HTMLDivElement | null>, id: string) {
  const shown = useRef(id)
  useEffect(() => {
    if (shown.current === id) return
    shown.current = id
    if (!window.location.hash) scroller.current?.scrollTo({ top: 0 })
  }, [scroller, id])
}
