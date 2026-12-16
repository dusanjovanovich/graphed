import { useState } from 'react'
import { useLocation } from 'react-router'
import { Share } from 'lucide-react'

import { safeLocalStorage, useMediaQuery } from '@graphed/hooks'
import { storageKey } from '@/lib/storage-key'
import { Notice } from '@graphed/ui'
import { automated } from '@/lib/automated'
import { m } from '@/paraglide/messages.js'

import { hintsInstall } from './install'

const SEEN_KEY = storageKey('install-hint')

// Safari on iOS has no install button a page can show, so the app says
// once how it is done: from the Share sheet. Shown from the second page of
// a visit, and never again once put away.
export function InstallHint() {
  const { pathname } = useLocation()
  // pages opened in this visit, counted as the address changes
  const [visit, setVisit] = useState({ path: pathname, pages: 1 })
  if (visit.path !== pathname) setVisit({ path: pathname, pages: visit.pages + 1 })
  const [seen, setSeen] = useState(() => safeLocalStorage.get(SEEN_KEY) !== null)
  // already opened from the Home Screen
  const standalone = useMediaQuery('(display-mode: standalone)')
  const shows = hintsInstall({
    userAgent: navigator.userAgent,
    touchPoints: navigator.maxTouchPoints,
    standalone,
    seen,
    pages: visit.pages,
    automated: automated(),
  })
  if (!shows) return null
  const dismiss = () => {
    safeLocalStorage.set(SEEN_KEY, '1')
    setSeen(true)
  }
  return (
    <Notice icon={<Share aria-hidden />} onDismiss={dismiss} dismissLabel={m.share_dismiss()}>
      {m.install_iosHint()}
    </Notice>
  )
}
