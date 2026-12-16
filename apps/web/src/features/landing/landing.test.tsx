import { screen, within } from '@testing-library/react'
import { describe, expect, expectTypeOf, it } from 'vitest'

import { structureKinds } from '@/routing'

import { renderApp } from '@/test/render-app'

import { families, type UnplacedStructure } from './structures'
import { STOPS } from './graph'

describe('the landing page', () => {
  it('reads as one headline and a heading per node, in the order they are met', () => {
    renderApp('/')
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    expect(h1s[0]).toHaveTextContent('Step through algorithms on what you build.')
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Your graph, not a canned example.',
      'Graphs, drawn your way.',
      'Many keys, words and bits.',
      'Watch it think.',
      'Then read why it works.',
      'Nothing to sign up for.',
      'Coming next.',
      'Build something. Watch it run.',
    ])
    // the side trips under the nodes they branch from
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Trees that search, heaps that sort.',
      'Sets that merge, ranges that add up.',
      'Then build it in C++.',
    ])
    // each node is a region named by its heading, with an anchor of its own
    for (const id of STOPS)
      expect(document.getElementById(id)).toHaveAttribute('aria-labelledby', `${id}-title`)
  })

  it('puts every structure in one family, a node each', () => {
    expectTypeOf<UnplacedStructure>().toBeNever()
    expect(Object.values(families).flat().toSorted()).toEqual([...structureKinds].toSorted())
  })

  it('shows a family’s structures one at a time, each with its words, screenshot and way in', async () => {
    const { user } = renderApp('/')
    const trees = within(document.getElementById('trees')!)
    const picker = trees.getByRole('group', { name: 'Trees that search, heaps that sort.' })
    expect(screen.queryAllByRole('group', { name: 'Structures' })).toHaveLength(0)
    expect(within(picker).getByRole('button', { name: 'Tree' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // one image per theme
    expect(trees.getAllByRole('img', { name: /red-black tree mid-insert/ })).toHaveLength(2)
    await user.click(within(picker).getByRole('button', { name: 'Heap' }))
    expect(trees.getByRole('link', { name: /heap/i })).toHaveAttribute('href', '/heap/build')
    expect(trees.queryAllByRole('img', { name: /red-black tree mid-insert/ })).toHaveLength(0)
    // a family of one has no buttons
    const graphs = within(document.getElementById('graphs')!)
    expect(graphs.queryByRole('group')).toBeNull()
    expect(graphs.getByRole('link', { name: 'Build a graph' })).toHaveAttribute(
      'href',
      '/graph/build',
    )
  })

  it('names what comes next, in order', () => {
    renderApp('/')
    const next = within(document.getElementById('next')!)
    expect(
      next.getAllByRole('listitem').map((item) => item.querySelector('strong')?.textContent),
    ).toEqual(['More on graphs', 'Flows and matching', 'Predict and compare'])
  })

  it('says what each node is in a paragraph and three points, and shows the views', () => {
    renderApp('/')
    expect(screen.getByText(/Double-click to add a node/)).toBeInTheDocument()
    expect(screen.getByText(/scrub its run like a video/)).toBeInTheDocument()
    for (const term of ['Draw', 'Weigh', 'Import', 'Thirty-four algorithms', 'Scrub', 'The idea'])
      expect(screen.getByText(term, { selector: 'strong' })).toBeInTheDocument()
    // the principles as points, not a table
    for (const term of ['No accounts', 'No ads', 'No analytics'])
      expect(screen.getByText(term, { selector: 'strong' })).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
    for (const name of [
      /The Build view/,
      /Dijkstra's algorithm halfway/,
      /The Learn view/,
      /The C\+\+ page/,
    ])
      expect(screen.getAllByRole('img', { name }).length).toBeGreaterThan(0)
  })

  it('leads from the C++ node to a structure’s C++ page', () => {
    renderApp('/')
    const cpp = within(document.getElementById('cpp')!)
    expect(cpp.getByRole('heading', { name: 'Then build it in C++.' })).toBeVisible()
    expect(cpp.getByRole('link', { name: /Build it in C\+\+/ })).toHaveAttribute(
      'href',
      '/tree/learn/cpp',
    )
  })

  it('shows the requests this page made instead of claiming its principles', () => {
    renderApp('/')
    const log = screen.getByRole('figure', { name: /requests this page made/ })
    expect(within(log).getByText('What did this page just do?')).toBeInTheDocument()
    expect(
      within(log).getByText('cookies set').nextElementSibling?.nextElementSibling,
    ).toHaveTextContent('none')
  })

  it('leads into the app from the first node and the last', async () => {
    const { user, router } = renderApp('/')
    const main = screen.getByRole('main')
    const links = within(main).getAllByRole('link', { name: /Open the app/ })
    expect(links).toHaveLength(2)
    await user.click(links[0]!)
    expect(router.state.location.pathname).toBe('/graph/build')
  })
})
