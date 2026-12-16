import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderApp } from '@/test/render-app'

import { FAILED } from '@/lib/resource'
import type { StructureKind } from '@/routing'

import type { CppStarter } from './cpp-data'
import type * as Sources from './cpp-sources'

// every structure with the starter a test gives it: two headers to fill in
// unless it says otherwise
const given = vi.hoisted(() => ({ starters: [] as CppStarter[] }))
vi.mock('./cpp-sources', async (original) => {
  const real = await original<typeof Sources>()
  return {
    ...real,
    useImplementation: (kind: StructureKind) => {
      const implementation = real.useImplementation(kind)
      return implementation === FAILED
        ? implementation
        : { ...implementation, starters: given.starters.map(({ name }) => name) }
    },
    starterTextOf: () => real.starterText(given.starters),
  }
})

describe('the starter', () => {
  it('is offered after the lead and at "Your turn", and copies every header', async () => {
    given.starters = [
      { name: 'tries/trieNode.h', text: 'class trieNode {};\n' },
      { name: 'tries/trie.h', text: 'class trie {};\n' },
    ]
    const { user } = renderApp('/trie/learn/cpp')
    expect(await screen.findByRole('heading', { level: 2, name: 'Your turn' })).toBeVisible()
    // by text: jsdom has no styles, so the hidden labels would join the name
    const buttons = screen.getAllByText('Copy the starter').map((label) => label.closest('button'))
    expect(buttons).toHaveLength(2)
    await user.click(buttons[0]!)
    // user-event's own clipboard
    expect(await navigator.clipboard.readText()).toBe(
      '// ---- starters/tries/trieNode.h ----\nclass trieNode {};\n\n// ---- starters/tries/trie.h ----\nclass trie {};\n',
    )
    expect(buttons[0]).toHaveAttribute('data-status', 'copied')
  })

  it('is not offered while a structure has none', async () => {
    given.starters = []
    renderApp('/trie/learn/cpp')
    expect(await screen.findByRole('heading', { level: 2, name: 'Your turn' })).toBeVisible()
    expect(screen.queryByText('Copy the starter')).toBeNull()
  })
})
