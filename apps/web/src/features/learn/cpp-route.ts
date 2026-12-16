// Learn's C++ page (/graph/learn/cpp), loaded on its first visit.
import type { LoaderFunctionArgs } from 'react-router'

import { loadAlgorithms } from '@/lib/algorithms'
import { getLocale } from '@/i18n'
import { loadAlgorithmTexts } from '@/i18n/algorithm-texts'
import { defaultStructure, structureOf } from '@/routing'

import { cppNote, cppNotes } from './cpp-notes'
import { preloadImplementation, preloadStarter } from './cpp-sources'

export { CppView as Component } from './cpp-view'

// The structure's algorithms and their texts (the nav and the headings
// name them), its note and its code, all before the page shows: nothing on
// it grows under the reader, and an address with a section can open at it.
export async function loader({ request }: LoaderFunctionArgs) {
  const kind = structureOf(new URL(request.url).pathname) ?? defaultStructure
  // the starter only for the copy button: started, not waited for
  void preloadStarter(kind)
  await Promise.all([
    loadAlgorithms(kind),
    loadAlgorithmTexts(kind),
    preloadImplementation(kind),
    cppNotes.preload(cppNote(kind), getLocale()),
  ])
  return { kind }
}
