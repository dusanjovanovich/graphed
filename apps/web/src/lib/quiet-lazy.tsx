import { useEffect, useEffectEvent, useState, type ComponentType } from 'react'

interface Opened {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// A part of the shell that opens on demand (a dialog, a sheet) and whose
// code loads on first use. If the code can't be loaded (offline before it
// was cached, or old files gone after a deploy), nothing is shown and the
// part closes again, so the page around it stays; the next open tries
// afresh, and only then, so a failure can't loop.
export function quietLazy<P extends Opened>(load: () => Promise<ComponentType<P>>) {
  let loaded: ComponentType<P> | null = null
  return function Quiet(props: P) {
    const [Part, setPart] = useState<ComponentType<P> | null>(() => loaded)
    const failed = useEffectEvent(() => props.onOpenChange(false))
    const wanted = props.open && Part === null
    useEffect(() => {
      if (!wanted) return undefined
      let current = true
      load().then(
        (part) => {
          loaded = part
          if (current) setPart(() => part)
        },
        () => {
          if (current) failed()
        },
      )
      return () => {
        current = false
      }
    }, [wanted])
    return Part ? <Part {...props} /> : null
  }
}
