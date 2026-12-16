import { useState } from 'react'

// The value, or the last one that wasn't undefined: for a part kept alive
// while hidden (React's <Activity>), whose input goes away while it isn't
// shown. Remembered while rendering, so nothing shows a stale value first.
export function useLastDefined<T>(value: T | undefined): T | undefined {
  const [last, setLast] = useState(value)
  if (value !== undefined && value !== last) setLast(value)
  return value ?? last
}
