import { noteSource, type Note } from '@/features/note'

// The note of each structure's C++ page, written beside the algorithms'
// notes (note/notes/cpp-<kind>/<locale>.mdx) but listed here, so only this
// page's route carries the list of them.
export const cppNotes = noteSource(
  import.meta.glob<{ default: Note }>('./notes/cpp-*/*.mdx', { base: '../note' }),
)

export const cppNote = (kind: string) => `cpp-${kind}`
