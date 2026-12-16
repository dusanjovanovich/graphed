import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { trieOf, trieSpec } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { caption, timeline } from '@/test/screen'
import { selectTrie } from '@/store/trie'

const toEnd = async (user: ReturnType<typeof renderApp>['user']) =>
  user.click(within(timeline()).getByRole('button', { name: 'Last step' }))

describe('tries in Run', () => {
  it('inserts the typed words, then uses the trie it ended with', async () => {
    const { user, store } = renderApp('/trie/run/trie-insert', { trie: trieOf('to') })
    await screen.findByRole('group', { name: 'Playback' })
    const words = screen.getByRole('textbox', { name: 'Words' })
    await user.clear(words)
    await user.type(words, 'tea ten{Enter}')
    await toEnd(user)
    expect(caption()).toHaveTextContent('Inserted 2 of 2 words')
    await user.click(screen.getByRole('button', { name: 'Use this trie' }))
    await waitFor(() => expect(trieSpec(selectTrie(store.getState()))).toBe('tea ten to'))
  })

  it('lists the words with a prefix, and keys the word ends', async () => {
    const { user } = renderApp('/trie/run/trie-prefix', { trie: trieOf('to tea ten in') })
    await screen.findByRole('group', { name: 'Playback' })
    const prefix = screen.getByRole('textbox', { name: 'Prefix' })
    await user.clear(prefix)
    await user.type(prefix, 'te{Enter}')
    await toEnd(user)
    expect(caption()).toHaveTextContent('2 words start with "te"')
    expect(screen.getByText('Word ends here')).toBeInTheDocument()
  })
})
