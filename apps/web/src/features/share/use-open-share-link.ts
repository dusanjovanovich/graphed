import { useEffect, useEffectEvent, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { useCanvasOf } from '@graphed/viz'
import { pathUnder } from '@/routing'
import { useAppDispatch } from '@/store'

import type { DecodeFailure } from './codec'
import type { Opened } from './link'
import { loadLink } from './load'
import { OPEN_FILE_EVENT } from './open-file-request'
import { isShareHash } from './share-hash'

// Opens a share link: on start, and when a link is pasted into this tab.
// The graph replaces the current one (undoably) at the saved positions,
// a run opens at its step, and the hash is removed so a reload or a copied
// URL doesn't load it again. A damaged link changes nothing; its reason is
// returned for a notice. When the code that opens links can't load
// (offline before it was cached), that is a failure too, and the hash
// stays, so a reload tries again.

// why a link didn't open: its own fault, or the app couldn't load its code
export type OpenFailure = DecodeFailure | 'unavailable'
export function useOpenShareLink() {
  const { hash, pathname, search } = useLocation()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const canvasOf = useCanvasOf()
  const [failure, setFailure] = useState<OpenFailure | null>(null)
  // a bug while opening, rethrown during render for the route's error view
  const [crash, setCrash] = useState<{ error: unknown } | null>(null)
  if (crash) throw crash.error

  // the decoded link is applied with the latest location
  const settle = useEffectEvent((opened: Opened) => {
    if (opened.ok) {
      canvasOf(opened.structure).placeGraph(opened.positions)
      for (const action of opened.actions) dispatch(action)
    }
    setFailure(opened.ok ? null : opened.reason)
    // a link of another structure opens under it
    const at = opened.ok ? pathUnder(pathname, opened.structure) : pathname
    void navigate({ pathname: at, search }, { replace: true })
  })

  // Decodes with the loaded code and applies it. Only the code failing to
  // load is "unavailable"; anything after it is a bug, not the network, and
  // goes to the route's error view.
  const open = useEffectEvent(
    (decode: (code: Awaited<ReturnType<typeof loadLink>>) => Promise<Opened>) => {
      let current = true
      void loadLink().then(
        (code) =>
          decode(code)
            .then((opened) => {
              if (current) settle(opened)
            })
            .catch((error: unknown) => {
              if (current) setCrash({ error })
            }),
        () => {
          if (current) setFailure('unavailable')
        },
      )
      return () => {
        current = false
      }
    },
  )

  useEffect(() => {
    const link = hash.slice(1)
    if (!isShareHash(link)) return
    return open(({ openHash }) => openHash(link))
  }, [hash])

  // a file picked with the Open a file command
  useEffect(() => {
    let stop: (() => void) | undefined
    const onFile = (event: Event) => {
      if (!(event instanceof CustomEvent) || typeof event.detail !== 'string') return
      const text: string = event.detail
      stop?.()
      stop = open(({ openFile }) => openFile(text))
    }
    window.addEventListener(OPEN_FILE_EVENT, onFile)
    return () => {
      window.removeEventListener(OPEN_FILE_EVENT, onFile)
      stop?.()
    }
  }, [])

  return { failure, dismiss: () => setFailure(null) }
}
