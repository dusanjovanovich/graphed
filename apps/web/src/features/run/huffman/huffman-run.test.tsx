import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderApp } from '@/test/render-app'
import { caption, timeline } from '@/test/screen'

describe('Huffman codes in Run', () => {
  it('builds the code and reads the table, offering no tree to use', async () => {
    const { user } = renderApp('/huffman/run/huffman-build', {
      huffman: { kind: 'huffman', text: 'abracadabra' },
    })
    await screen.findByRole('group', { name: 'Playback' })
    await user.click(within(timeline()).getByRole('button', { name: 'Last step' }))
    expect(caption()).toHaveTextContent('23 bits instead of 88 with 8 bits a letter')
    expect(screen.getByText('Codes')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Use this/ })).not.toBeInTheDocument()
  })

  it("says an empty text can't be coded", async () => {
    renderApp('/huffman/run/huffman-encode', { huffman: { kind: 'huffman', text: '' } })
    expect(await screen.findByText('Type some text first')).toBeInTheDocument()
  })
})
