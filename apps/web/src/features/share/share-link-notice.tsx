import { Link2Off } from 'lucide-react'

import { Notice } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'

import { useOpenShareLink, type OpenFailure } from './use-open-share-link'

const reasons: Record<OpenFailure, () => string> = {
  unavailable: m.share_failed_unavailable,
  version: m.share_failed_version,
  corrupt: m.share_failed_corrupt,
  invalid: m.share_failed_corrupt,
  tooLarge: m.share_failed_tooLarge,
}

// Opens share links, and says so when one can't be opened.
export function ShareLinkNotice() {
  const { failure, dismiss } = useOpenShareLink()
  if (!failure) return null
  return (
    <Notice
      alert
      tone="danger"
      icon={<Link2Off aria-hidden />}
      onDismiss={dismiss}
      dismissLabel={m.share_dismiss()}
    >
      {reasons[failure]()}
    </Notice>
  )
}
