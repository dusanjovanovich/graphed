import { Navigate, type RouteObject } from 'react-router'

import { CPP_PAGE, paths, structureKinds, viewHandle, type StructureKind } from '@/routing'

import { HydrateFallback } from './hydrate-fallback'
import { loadBuild, loadLanding, loadLearn, loadLearnCpp, loadRun, loadShell } from './lazy-routes'
import { NotFound } from './not-found'
import { RouteError } from './route-error'

// The app's routes. The landing page is `/`; the app is under its
// structure (/graph/build), each structure with the same three views. Everything loads on first use, so
// the landing page doesn't carry the editor, and the editor doesn't carry
// the landing page. URLs are built with `paths`.
export const routes: RouteObject[] = [
  {
    path: '/',
    ErrorBoundary: RouteError,
    HydrateFallback,
    lazy: async () => ({ Component: (await loadLanding()).LandingRoute }),
  },
  {
    // the shell: top bar, rail and the view
    // The shell arrives with what this tab had before a reload already
    // read, so its first frame shows it; a tab that saved nothing waits for
    // nothing more than the shell's code.
    lazy: async () => {
      const shell = await loadShell()
      await shell.readSession()
      return { Component: shell.AppLayout }
    },
    HydrateFallback,
    // last resort, for a crash in the shell itself
    ErrorBoundary: RouteError,
    children: [
      {
        // a pathless route, so an error replaces only the view, not the shell
        ErrorBoundary: RouteError,
        children: [...structureKinds.map(structureRoutes), { path: '*', Component: NotFound }],
      },
    ],
  },
]

// One structure's views, under its own static segment (/graph/…), so every
// page is a plain path to prerender.
function structureRoutes(kind: StructureKind): RouteObject {
  return {
    path: kind,
    children: [
      { index: true, element: <Navigate to={paths.build(kind)} replace /> },
      {
        path: 'build',
        handle: viewHandle('build'),
        lazy: async () => {
          const { BuildView, buildPartsLoader } = await loadBuild()
          // a structure's editor that loads on its own arrives with the view
          const loader = buildPartsLoader(kind)
          return { Component: BuildView, ...(loader && { loader }) }
        },
      },
      {
        path: 'run/:algorithm?',
        handle: viewHandle('run'),
        lazy: async () => {
          const { Component, loader } = await loadRun()
          return { Component, loader }
        },
      },
      {
        // the structure in C++: a static segment, so it wins over an
        // algorithm's (no algorithm has its name)
        path: `learn/${CPP_PAGE}`,
        handle: viewHandle('learn'),
        lazy: async () => {
          const { Component, loader } = await loadLearnCpp()
          return { Component, loader }
        },
      },
      {
        path: 'learn/:algorithm?',
        handle: viewHandle('learn'),
        lazy: async () => {
          const { Component, loader } = await loadLearn()
          return { Component, loader }
        },
      },
    ],
  }
}
