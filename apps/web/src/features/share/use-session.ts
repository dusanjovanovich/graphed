import { useEffect, useEffectEvent, useLayoutEffect } from 'react'

import { useCanvasOf } from '@graphed/viz'
import { useAppDispatch, useAppStore } from '@/store'

import { loadSession } from './load'
import { keepSession, takeSession } from './session-start'
import { useShareContext } from './use-share-link'

// the code that writes a session, once it has loaded
let code: Awaited<ReturnType<typeof loadSession>> | null = null

// Keeps the tab's structures through a reload: puts back what the shell's
// loader read, before the first paint, and saves when the page is left or
// hidden (a phone may never say more than "hidden").
export function useSession() {
  const store = useAppStore()
  const dispatch = useAppDispatch()
  const canvasOf = useCanvasOf()
  const context = useShareContext()

  useLayoutEffect(() => {
    for (const restored of takeSession()) {
      // where the nodes were, as an opened link places them: left loose,
      // the layout would settle again into another shape
      canvasOf(restored.structure).placeGraph(restored.positions)
      for (const action of restored.actions) dispatch(action)
    }
  }, [canvasOf, dispatch])

  const save = useEffectEvent(() => {
    if (!code) return
    const { structure, algorithm } = context()
    const text = code.sessionOf(store.getState(), {
      structure,
      algorithm,
      positionsOf: (kind) => canvasOf(kind).layout.positions(),
    })
    if (text !== null) keepSession(text)
  })

  useEffect(() => {
    // after the first screen has settled: nothing here is needed to show it
    const timer = setTimeout(() => {
      loadSession().then(
        (loaded) => (code = loaded),
        () => {
          // offline before it was cached: this visit isn't saved
        },
      )
    }, 1500)
    const onHidden = () => {
      if (document.visibilityState === 'hidden') save()
    }
    window.addEventListener('pagehide', save)
    document.addEventListener('visibilitychange', onHidden)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pagehide', save)
      document.removeEventListener('visibilitychange', onHidden)
    }
  }, [])
}
