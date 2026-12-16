import { useLoaderData } from 'react-router'

import { useLastDefined } from '@graphed/hooks'

import type { AnyAlgorithm } from '@graphed/engine'

import type { algorithmRoute } from './algorithm-loader'

// In a module of its own, so importing the loader's module from the
// initial JS (routes) doesn't keep the algorithm registry there.
type Loaded = Awaited<ReturnType<ReturnType<typeof algorithmRoute>>>

// The current route's algorithm, as its algorithmRoute loader found it. A view
// kept alive while hidden (app/view-host.tsx) outlives its route's data;
// it keeps the algorithm it last showed.
export function useAlgorithm(): AnyAlgorithm {
  const loaded = useLastDefined(useLoaderData<Loaded | undefined>())
  if (!loaded) throw new Error('useAlgorithm outside a route with algorithmRoute')
  return loaded.algorithm
}
