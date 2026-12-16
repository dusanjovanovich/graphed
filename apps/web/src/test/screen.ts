import { act, screen } from '@testing-library/react'

import { graphOf, type Graph } from '@graphed/engine'
import { graphLoaded } from '@/store/document'

import { renderApp } from './render-app'

// The app's parts by their accessible names, for component tests: one
// place to change when a name does.
export const canvas = () => screen.getByRole('group', { name: 'Graph canvas' })
export const caption = () => screen.getByRole('status', { name: 'Current step' })
export const timeline = () => screen.getByRole('group', { name: 'Playback' })
// the desktop pane (the phone sheet holds a second copy when opened)
export const pane = () => screen.getByRole('complementary')

// Run at `path` on a graph (edges as text, or a built graph), once the
// player is showing.
export async function openRun(path = '/graph/run/bfs', graph: Graph | string = 'A-B B-C') {
  const app = renderApp(path)
  act(
    () => void app.store.dispatch(graphLoaded(typeof graph === 'string' ? graphOf(graph) : graph)),
  )
  await screen.findByRole('group', { name: 'Playback' })
  return app
}
