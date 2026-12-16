import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { graphOf, registry } from '@graphed/engine'
import { graphLoaded } from '@/store/document'
import { selectCodeLanguage } from '@/store/preferences'
import { renderApp } from '@/test/render-app'

import { hasCode } from './code-sources'
import { pane } from '@/test/screen'

const current = (listing: HTMLElement) =>
  within(listing)
    .getAllByRole('listitem')
    .filter((li) => li.dataset['active'] !== undefined)
    .map((li) => li.textContent?.replace(/^\d+/, '').trim())

describe('the code tabs', () => {
  it('have code for every algorithm', () => {
    expect(registry.all.filter((a) => !hasCode(a.id)).map((a) => a.id)).toEqual([])
  })

  it('show the step in Python and TypeScript, and remember the choice', async () => {
    const app = renderApp('/graph/run/bfs')
    await act(async () => void app.store.dispatch(graphLoaded(graphOf('A-B B-C'))))
    await screen.findByRole('group', { name: 'Playback' })
    await app.user.click(within(pane()).getByRole('tab', { name: 'Code' }))

    await app.user.click(within(pane()).getByRole('radio', { name: 'Python' }))
    const python = await within(pane()).findByRole('list', { name: 'Python' })
    expect(current(python)).toEqual(['visited = {start}', 'queue = deque([start])'])
    expect(selectCodeLanguage(app.store.getState())).toBe('python')

    await app.user.click(screen.getByRole('button', { name: 'Next step' }))
    await waitFor(() => expect(current(python)).toEqual(['u = queue.popleft()']))

    await app.user.click(within(pane()).getByRole('radio', { name: 'TypeScript' }))
    const ts = await within(pane()).findByRole('list', { name: 'TypeScript' })
    expect(current(ts)).toEqual(['for (let u = queue.shift(); u; u = queue.shift()) {'])
  })

  it('show the step in C++ for the graph algorithms', async () => {
    const app = renderApp('/graph/run/bfs')
    await act(async () => void app.store.dispatch(graphLoaded(graphOf('A-B B-C'))))
    await screen.findByRole('group', { name: 'Playback' })
    await app.user.click(within(pane()).getByRole('tab', { name: 'Code' }))

    await app.user.click(within(pane()).getByRole('radio', { name: 'C++' }))
    const cpp = await within(pane()).findByRole('list', { name: 'C++' })
    expect(current(cpp)).toEqual([
      'std::unordered_set<string> visited{start};',
      'std::queue<string> queue;',
      'queue.push(start);',
    ])
    expect(selectCodeLanguage(app.store.getState())).toBe('cpp')

    await app.user.click(screen.getByRole('button', { name: 'Next step' }))
    await waitFor(() => expect(current(cpp)).toEqual(['string u = queue.front();', 'queue.pop();']))
  })
})
