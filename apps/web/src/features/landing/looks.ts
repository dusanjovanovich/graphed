// A node's look on the canvas, for the state the walk gives it (the
// world, the map and the phone's spine all draw it this way).
export const looks = {
  unseen: 'idle',
  frontier: 'frontier',
  current: 'current',
  done: 'done',
} as const
