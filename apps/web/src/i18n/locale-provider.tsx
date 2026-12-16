import { Fragment, type ReactNode } from 'react'

import { useLocale } from './use-locale'

// Re-renders everything below in the new language. Keyed by the locale, so
// even memoized components pick up the new texts; state that matters lives
// in the store and the canvas controller, above this provider.
export function LocaleProvider({ children }: { children: ReactNode }) {
  const locale = useLocale()
  return <Fragment key={locale}>{children}</Fragment>
}
