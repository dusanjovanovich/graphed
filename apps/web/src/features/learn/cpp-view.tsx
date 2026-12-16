import { Suspense, useEffect, useRef, type RefObject } from 'react'
import { useLocation } from 'react-router'
import { useKeptScroll, useScrollSpy } from '@graphed/hooks'

import { Button, Heading, Hint, proseElements, Stack } from '@graphed/ui'
import { NoteBody } from '@/features/note'
import { useLocale } from '@/i18n'
import { FAILED } from '@/lib/resource'
import { m } from '@/paraglide/messages.js'
import { CPP_PAGE, useActiveStructure, useRouteMeta, type StructureKind } from '@/routing'

import { Code } from './cpp-code'
import { cppNote, cppNotes } from './cpp-notes'
import { AlgorithmHeading, CopyStarter, RunLink } from './cpp-note-parts'
import { retryImplementation, useImplementation } from './cpp-sources'
import { cppTexts } from './cpp-texts'
import { LearnShell } from './learn-shell'
import { PageToc } from './page-toc'

// everything the page's note renders
const components = { ...proseElements, Code, AlgorithmHeading, RunLink, CopyStarter }

// Learn's page of the structure built in C++, laid out as a note is: the
// notes down the left, the page's own note in the middle (the structure's
// core in C++, explained piece by piece, then what is left to the reader),
// and "On this page" on the right, listing both levels.
export function CppView() {
  const kind = useActiveStructure()
  const locale = useLocale()
  const texts = cppTexts(kind)
  useRouteMeta({ title: m.meta_cpp({ title: texts.title() }), description: texts.lead() })
  const scroller = useRef<HTMLDivElement>(null)
  // a language switch remounts the view: the reader stays where they were
  useKeptScroll(`learn:${kind}:${CPP_PAGE}`, scroller)
  useHashTarget(scroller)
  const toc = useScrollSpy(scroller, 'article h2, article h3', { key: `${kind}.${locale}` })
  return (
    <LearnShell
      scroller={scroller}
      kind={kind}
      current={CPP_PAGE}
      aside={<PageToc entries={toc.sections} active={toc.active} />}
    >
      <Heading level={1} size="heading">
        {texts.title()}
      </Heading>
      {/* a cold load (rare: the loader preloads) holds the note's place */}
      <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
        <CppNote kind={kind} />
      </Suspense>
    </LearnShell>
  )
}

// The note, once its code is there (the loader waited for both; a cold
// load holds the page's place); without the code, a way to try again.
function CppNote({ kind }: { kind: StructureKind }) {
  const implementation = useImplementation(kind)
  if (implementation === FAILED)
    return (
      <Stack gap="2" align="start">
        <Hint live>{m.code_failed()}</Hint>
        <Button size="sm" variant="outline" onClick={() => void retryImplementation(kind)}>
          {m.error_retry()}
        </Button>
      </Stack>
    )
  return (
    <NoteBody
      algorithm={cppNote(kind)}
      notes={cppNotes}
      components={components}
      placeholder="min-h-screen"
    />
  )
}

// a section's id from the address; a malformed one (#%) names none
function decodeHash(hash: string) {
  try {
    return decodeURIComponent(hash.slice(1))
  } catch {
    return ''
  }
}

// An address with a section (/tree/learn/cpp#avl-insert) opens at it, and
// so does a later link to another section of the page. The code is there
// already: the loader waited for it. Only the view scrolls (scrollIntoView
// would move the shell around it too).
function useHashTarget(scroller: RefObject<HTMLDivElement | null>) {
  const { hash } = useLocation()
  useEffect(() => {
    const view = scroller.current
    const target = hash ? document.getElementById(decodeHash(hash)) : null
    if (!view || !target) return
    const top = target.getBoundingClientRect().top - view.getBoundingClientRect().top
    view.scrollTo({ top: view.scrollTop + top })
  }, [scroller, hash])
}
