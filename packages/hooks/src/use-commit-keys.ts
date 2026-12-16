import type { KeyboardEvent } from 'react'

import { useLatest } from './use-latest'

export interface CommitKeys {
  // Enter
  onCommit?: (() => void) | undefined
  // Escape
  onCancel?: (() => void) | undefined
}

// A keydown handler for inline editing: Enter commits, Escape cancels.
//   <input onKeyDown={useCommitKeys({ onCommit: save, onCancel: reset })} />
export function useCommitKeys(keys: CommitKeys) {
  const latest = useLatest(keys)
  return (event: KeyboardEvent) => {
    // Enter while an input method is composing picks a candidate, not commits
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) latest.current.onCommit?.()
    else if (event.key === 'Escape') latest.current.onCancel?.()
  }
}
