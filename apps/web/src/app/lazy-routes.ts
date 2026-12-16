import type { StructureKind, View } from '@/routing'
import { retryable } from '@/lib/retryable'

// Route modules loaded on first use; a failed load isn't remembered, so
// "Try again" really tries again.
export const loadShell = retryable(() => import('./app-layout'))
export const loadBuild = retryable(() => import('@/features/editor'))
export const loadLanding = retryable(() => import('./landing-route'))
export const loadRun = retryable(() => import('@/features/run'))
export const loadLearn = retryable(() => import('@/features/learn'))
export const loadLearnCpp = retryable(() => loadLearn().then((learn) => learn.loadCppPage()))

// starts a download early, e.g. when the pointer rests on a view tab
export const preload = (load: () => Promise<unknown>) => () => {
  load().catch(() => {
    // a failed preload is retried by the real navigation
  })
}

// Starts loading what a visit to a structure's view needs, when the pointer
// rests on a link to it or it takes focus: the view's code, then the
// structure's own parts for that view.
export function warmStructure(kind: StructureKind, view: View | null): void {
  const parts =
    view === 'run'
      ? loadRun().then((run) => run.warmParts(kind))
      : view === 'learn'
        ? loadLearn().then((learn) => learn.warmParts(kind))
        : loadBuild().then((build) => build.buildPartsLoader(kind)?.())
  parts.catch(() => {
    // a failed preload is retried by the real navigation
  })
}

// Runs `work` once the page is idle; where there's no requestIdleCallback
// (Safari), after a short delay instead. Returns a cancel function.
export function whenIdle(work: () => void, fallbackMs = 1500): () => void {
  if (typeof requestIdleCallback !== 'undefined') {
    const handle = requestIdleCallback(work, { timeout: fallbackMs * 2 })
    return () => cancelIdleCallback(handle)
  }
  const handle = setTimeout(work, fallbackMs)
  return () => clearTimeout(handle)
}
