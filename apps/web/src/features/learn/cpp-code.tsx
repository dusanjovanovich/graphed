import { CodeListing, Text } from '@graphed/ui'
import { listingLine } from '@/features/code'
import { FAILED } from '@/lib/resource'
import { m } from '@/paraglide/messages.js'
import { useActiveStructure } from '@/routing'

import { shownLines } from './cpp-lines'
import { useImplementation } from './cpp-sources'

// A piece of the structure's C++ in a note: `<Code file="bTree.h"
// section="split" />`, or only some of its lines (`lines="125-141"`, as
// numbered in the file). Shown as an editor shows it: a strip with the
// file's name and the class the code is inside, then the code, numbered
// as in the file, scrolling sideways inside itself. The page's loader has
// the code ready, so nothing waits here.
export function Code({
  file,
  section,
  lines,
}: {
  file: string
  section: string
  lines?: string | undefined
}) {
  const implementation = useImplementation(useActiveStructure())
  if (implementation === FAILED) return null
  const source = implementation.files.find((each) => each.name === file)
  const part = source?.sections.find((each) => each.name === section)
  const shown = part ? shownLines(part, lines) : null
  if (!part || !shown) throw new Error(`No C++ at ${file} ${section} ${lines ?? ''}`)
  const where = part.inClass ? m.cpp_inClass({ name: part.inClass }) : null
  const last = shown.start + shown.lines.length - 1
  return (
    <div className="my-2 border border-border-subtle bg-surface-1">
      <CodeListing
        code
        layout="scroll"
        follow={false}
        start={shown.start}
        label={[`${file} ${shown.start}–${last}`, where].filter(Boolean).join(' · ')}
        lines={shown.lines.map((runs, i) => listingLine(runs, String(i)))}
        header={
          <>
            <Text size="label" mono className="text-foreground">
              {file}
            </Text>
            {where && (
              <Text size="label" tone="muted" truncate>
                {where}
              </Text>
            )}
          </>
        }
      />
    </div>
  )
}
