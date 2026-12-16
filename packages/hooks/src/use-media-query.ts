import { useCallback, useSyncExternalStore } from 'react'

// Live result of a CSS media query. `fallback` is used where matchMedia
// doesn't exist (tests, very old browsers).
export function useMediaQuery(query: string, fallback = false): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof matchMedia === 'undefined') return () => {}
      const list = matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => (typeof matchMedia === 'undefined' ? fallback : matchMedia(query).matches),
    () => fallback,
  )
}

export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)')
}

export type ColorScheme = 'light' | 'dark'

export function usePrefersColorScheme(): ColorScheme {
  return useMediaQuery('(prefers-color-scheme: dark)', true) ? 'dark' : 'light'
}
