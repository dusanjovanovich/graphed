// A structure's C++ implementation as the build emits it (a `?cpp` import
// of the engine's manifest, build/implementation.ts): its files, each cut
// into its sections, every line already split into runs of one kind of
// token (the kinds' numbers are TOKEN_KINDS'). Marker lines are left out;
// each section says where it starts in the file. The starter's headers
// are plain text, to be copied, in a module of their own (`?starter`). No
// imports, so the build can read it too.

export type CppRole = 'structure' | 'algorithms' | 'support'

export type CppRuns = readonly (readonly [kind: number, text: string])[]

export interface CppSection {
  // a structure part (node, class) or an algorithm's id; '' for the lines
  // before a file's first marker
  name: string
  startLine: number
  // the marker's indentation, so the file can be put back together
  indent: string
  // the class a member function's section is inside
  inClass: string | null
  lines: readonly CppRuns[]
}

export interface CppFile {
  name: string
  role: CppRole
  finalNewline: boolean
  sections: readonly CppSection[]
}

// a header of the starter, as it is on disk
export interface CppStarter {
  // its path under the collection's starters/ ('trees/avlTree.h')
  name: string
  text: string
}

export interface CppImplementation {
  files: readonly CppFile[]
  // the starter's headers, by their paths under the collection's starters/
  // (their text loads on its own: cpp-sources)
  starters: readonly string[]
}
