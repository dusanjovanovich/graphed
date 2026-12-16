import type { CSSProperties } from 'react'

// A card's two columns on wide screens: its text and its media (a
// screenshot, the request log), in pixels, with the gap between them
export interface Columns {
  text: number
  media: number
  gap: number
}

// The props that lay a card out: in its two columns when given them,
// otherwise as one column, the media under the text (phones)
export function columnsLayout(columns: Columns | undefined): {
  style?: CSSProperties
  className?: string
} {
  if (!columns) return { className: 'flex flex-col gap-6' }
  return {
    style: {
      display: 'grid',
      gridTemplateColumns: `${columns.text}px ${columns.media}px`,
      columnGap: columns.gap,
      alignItems: 'start',
    },
  }
}
