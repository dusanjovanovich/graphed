import { useCallback, useEffect, useState } from 'react'

export type CopyStatus = 'copied' | 'failed'

// whether the text reached the clipboard; a text given as it is goes
// there before anything is awaited
async function write(text: string | Promise<string>): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(typeof text === 'string' ? text : await text)
    return true
  } catch {
    return false
  }
}

// Copies text to the clipboard and reports how it went for a few seconds,
// for a "Copied" status. Never throws: a missing clipboard, a refused
// permission or a text that failed to arrive is the 'failed' status. A
// text given as it is is written at once, within the click that asked
// (Safari allows the write only then); one still on its way is written
// when it arrives.
export function useCopy(resetMs = 3000) {
  // a fresh object per copy, so copying twice restarts the timer
  const [result, setResult] = useState<{ status: CopyStatus } | null>(null)

  useEffect(() => {
    if (!result) return
    const timer = setTimeout(() => setResult(null), resetMs)
    return () => clearTimeout(timer)
  }, [result, resetMs])

  const copy = useCallback(async (text: string | Promise<string>) => {
    const copied = await write(text)
    setResult({ status: copied ? 'copied' : 'failed' })
    return copied
  }, [])
  const reset = useCallback(() => setResult(null), [])

  return { copy, status: result?.status ?? null, reset }
}
