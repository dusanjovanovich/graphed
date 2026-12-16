// How wide a card's screenshot shows, for picking the shot's size: its
// media column in the world, else the spine's content column.
export const mediaSizes = (columns: { media: number } | undefined) =>
  columns ? `${columns.media}px` : '(min-width: 48rem) 40rem, calc(100vw - 6rem)'
