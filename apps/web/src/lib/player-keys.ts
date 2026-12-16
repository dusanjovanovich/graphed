import type { Hotkey } from '@graphed/hooks'

// The player's keys, by what they do: Run binds them (use-player-shortcuts),
// the timeline shows them on its buttons and the shortcuts sheet lists them.
// Plain data here, so the sheet doesn't load the player to show them.
export const playerKeys = {
  playPause: [{ key: ' ' }],
  previous: [{ key: 'ArrowLeft' }],
  next: [{ key: 'ArrowRight' }],
  first: [{ key: 'Home' }],
  last: [{ key: 'End' }],
  slower: [{ key: '[' }],
  faster: [{ key: ']' }],
  detailed: [{ key: '.' }],
} as const satisfies Record<string, readonly Hotkey[]>
