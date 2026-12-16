import { Suspense, useDeferredValue } from 'react'

import { Button, CodeListing, Hint, SegmentedControl, Stack } from '@graphed/ui'
import { algorithmKeys, type AnyAlgorithm } from '@graphed/engine'
import { engineText } from '@/i18n'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { codeLanguageChanged, selectCodeLanguage, type CodeLanguage } from '@/store/preferences'

import { FAILED } from '@/lib/resource'

import { retryListing, useListing, type Implementation } from './code-sources'
import { listingLine } from './listing-line'

// the languages' names, the same in every language
const NAMES: Record<Implementation, string> = {
  typescript: 'TypeScript',
  python: 'Python',
  cpp: 'C++',
}

// An algorithm as pseudocode, TypeScript, Python or C++ (a remembered
// choice), with the current step's line highlighted in each. Run passes
// the line; Learn shows the code without one.
export function CodeView({
  algorithm,
  line,
  className,
}: {
  algorithm: AnyAlgorithm
  line?: string | undefined
  // the listing's text size: the pane's caption by default, Learn reads
  // it at body size
  className?: string | undefined
}) {
  const dispatch = useAppDispatch()
  const chosen = useAppSelector(selectCodeLanguage)
  // the listing shown follows the choice once the new one has loaded, so
  // switching never blanks the code in between
  const language = useDeferredValue(chosen)
  return (
    <Stack gap="2">
      {/* an editor's file tabs: they fit any pane's width, never overflow */}
      <SegmentedControl<CodeLanguage>
        variant="tabs"
        size="default"
        label={m.code_language()}
        value={chosen}
        onValueChange={(value) => dispatch(codeLanguageChanged(value))}
        options={[
          { value: 'pseudocode', label: m.code_pseudocode() },
          { value: 'typescript', label: NAMES.typescript },
          { value: 'python', label: NAMES.python },
          { value: 'cpp', label: NAMES.cpp },
        ]}
      />
      {language === 'pseudocode' ? (
        <CodeListing
          label={m.code_pseudocode()}
          lines={algorithm.pseudocode.map((pseudo) => ({
            id: pseudo.id,
            text: engineText(algorithmKeys.line(algorithm, pseudo.id)),
            indent: pseudo.indent,
          }))}
          active={line}
          className={className}
        />
      ) : (
        // a cold load (rare: the loaders preload) holds the listing's place
        <Suspense fallback={<div className="min-h-40" aria-busy="true" />}>
          <SourceListing
            key={`${algorithm.id}.${language}`}
            algorithm={algorithm.id}
            language={language}
            line={line}
            className={className}
          />
        </Suspense>
      )}
    </Stack>
  )
}

function SourceListing({
  algorithm,
  language,
  line,
  className,
}: {
  algorithm: string
  language: Implementation
  line: string | undefined
  className: string | undefined
}) {
  const listing = useListing(algorithm, language)
  if (listing === FAILED)
    return (
      <Stack gap="2" align="start" className="px-3">
        {/* live: a retry that fails again is announced */}
        <Hint live>{m.code_failed()}</Hint>
        <Button size="sm" variant="outline" onClick={() => void retryListing(algorithm, language)}>
          {m.error_retry()}
        </Button>
      </Stack>
    )
  const lines = listing.map((each, i) => listingLine(each.tokens, String(i)))
  const active = line
    ? listing.flatMap((code, i) => (code.ids.includes(line) ? [String(i)] : []))
    : []
  return (
    <CodeListing code label={NAMES[language]} lines={lines} active={active} className={className} />
  )
}
