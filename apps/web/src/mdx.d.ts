// Learn notes (features/note/notes/*.mdx), compiled by @mdx-js/rollup.
declare module '*.mdx' {
  import type { ComponentType } from 'react'

  const Note: ComponentType<{ components?: Readonly<Record<string, unknown>> }>
  export default Note
}
