// Code listings highlighted while building (build/highlight-plugin.ts).
declare module '*?highlight' {
  import type { HighlightedLine } from '@/features/code/token-kinds'

  const lines: readonly HighlightedLine[]
  export default lines
}

// A structure's whole C++ implementation, highlighted while building.
declare module '*?cpp' {
  import type { CppImplementation } from '@/features/learn/cpp-data'

  const implementation: CppImplementation
  export default implementation
}

// Its starter's headers as they are on disk, for the copy button.
declare module '*?starter' {
  import type { CppStarter } from '@/features/learn/cpp-data'

  const starter: readonly CppStarter[]
  export default starter
}
