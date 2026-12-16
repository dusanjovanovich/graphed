import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { trieOf, trieSpec, type Trie } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { selectTrie } from '@/store/trie'

const canvas = () => screen.getByRole('group', { name: 'Trie canvas' })
const inspector = () => screen.getByRole('complementary')

// the trie's Build, once its editor (which loads with the route) is there
async function openTrie(trie?: Trie) {
  const app = renderApp('/trie/build', trie ? { trie } : {})
  await screen.findByRole('group', { name: 'Trie canvas' })
  return app
}

describe('the trie editor', () => {
  it('shows a node per prefix, named by it, and ringed words', async () => {
    await openTrie(trieOf('to tea'))
    expect(screen.getByRole('heading', { level: 1, name: 'Build a trie' })).toBeInTheDocument()
    expect(within(canvas()).getByRole('button', { name: /^The root/ })).toBeInTheDocument()
    expect(within(canvas()).getByRole('button', { name: /^Node te\b/ })).toBeInTheDocument()
    expect(within(canvas()).getByRole('button', { name: /^Node tea, a word/ })).toBeInTheDocument()
  })

  it('adds typed words one after another, and refuses one already there', async () => {
    const { user, store } = await openTrie(trieOf('to'))
    await user.keyboard('n')
    const field = within(inspector()).getByRole('textbox', { name: 'Add a word' })
    await waitFor(() => expect(field).toHaveFocus())
    await user.type(field, 'Tea{Enter}')
    await user.type(field, 'ten{Enter}')
    expect(trieSpec(selectTrie(store.getState()))).toBe('tea ten to')
    await user.type(field, 'to')
    expect(within(inspector()).getByText('That word is in the trie already.')).toBeInTheDocument()
  })

  it("shows a node's words and removes the selected one", async () => {
    const { user, store } = await openTrie(trieOf('te tea ten'))
    await user.click(within(canvas()).getByRole('button', { name: /^Node te, a word/ }))
    expect(within(inspector()).getByText('te, tea, ten')).toBeInTheDocument()
    await user.keyboard('{Delete}')
    expect(trieSpec(selectTrie(store.getState()))).toBe('tea ten')
  })

  it('disables the word field and says why when it is full', async () => {
    const letters = 'abcdefghijklmnopqrstuvwxyz'.split('')
    const words = [...letters, 'aa', 'bb', 'cc', 'dd']
    await openTrie(trieOf(words.join(' ')))
    expect(within(inspector()).getByRole('textbox', { name: 'Add a word' })).toBeDisabled()
    // said once, by the summary, not again under the field
    expect(within(inspector()).getAllByText('This trie is full: 30 words at most.')).toHaveLength(1)
  })
})
