import { createElement, Suspense, useEffect } from 'react'

import { Button, Hint, Prose, Stack } from '@graphed/ui'
import { addLocalePreparer, useLocale } from '@/i18n'
import { FAILED } from '@/lib/resource'
import { m } from '@/paraglide/messages.js'

import { algorithmNotes, useNoteIn, type NoteSource } from './notes'

type Components = Readonly<Record<string, unknown>>

// An algorithm's note in the current language, as prose (or another
// note, from another set: a C++ page's). It reads the loaded note (the
// loaders start it); a cold load holds its place. On a language switch the
// note in the new language is loaded before the app re-renders in it, so
// the page never blanks.
export function NoteBody({
  algorithm,
  notes = algorithmNotes,
  components,
  className,
  placeholder,
}: {
  algorithm: string
  notes?: NoteSource | undefined
  components: Components
  className?: string | undefined
  // the space a loading note keeps (min-h-*), so what follows doesn't jump
  placeholder: string
}) {
  const locale = useLocale()
  useEffect(() => addLocalePreparer((next) => notes.preload(algorithm, next)), [algorithm, notes])
  return (
    <>
      {!notes.has(algorithm, locale) && <Hint>{m.learn_untranslated()}</Hint>}
      <Suspense fallback={<div className={placeholder} aria-busy="true" />}>
        <Note
          key={`${algorithm}.${locale}`}
          algorithm={algorithm}
          locale={locale}
          notes={notes}
          components={components}
          className={className}
        />
      </Suspense>
    </>
  )
}

function Note({
  algorithm,
  locale,
  notes,
  components,
  className,
}: {
  algorithm: string
  locale: string
  notes: NoteSource
  components: Components
  className: string | undefined
}) {
  const note = useNoteIn(notes, algorithm, locale)
  if (note === FAILED)
    return (
      <Stack gap="2" align="start">
        {/* live: a retry that fails again is announced */}
        <Hint tone="danger" live>
          {m.learn_failed()}
        </Hint>
        <Button size="sm" variant="outline" onClick={() => void notes.retry(algorithm, locale)}>
          {m.error_retry()}
        </Button>
      </Stack>
    )
  if (!note) return null
  return <Prose className={className}>{createElement(note, { components })}</Prose>
}
