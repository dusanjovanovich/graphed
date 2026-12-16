import { useState, useSyncExternalStore } from 'react'
import { RefreshCw } from 'lucide-react'

import { Button, Notice } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'

import { applyUpdate, subscribeUpdate, updateState } from './service-worker'

// A quiet notice when a new version has been downloaded. Nothing changes
// until the user reloads, so no work is lost mid-run; it can be put away
// to finish what's on screen first.
export function UpdateNotice() {
  const state = useSyncExternalStore(subscribeUpdate, updateState, () => 'none' as const)
  // put away for this state: a later update shows again
  const [dismissed, setDismissed] = useState<typeof state | null>(null)
  if (state === 'none' || dismissed === state) return null
  return (
    <Notice
      icon={<RefreshCw aria-hidden />}
      onDismiss={() => setDismissed(state)}
      dismissLabel={m.share_dismiss()}
      actions={
        <Button size="sm" onClick={applyUpdate}>
          {m.update_reload()}
        </Button>
      }
    >
      {state === 'elsewhere' ? m.update_elsewhere() : m.update_ready()}
    </Notice>
  )
}
