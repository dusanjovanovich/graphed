import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { Huffman } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { selectHuffman } from '@/store/huffman'

const canvas = () => screen.getByRole('group', { name: 'Huffman canvas' })
const inspector = () => screen.getByRole('complementary')
const text = (value: string): Huffman => ({ kind: 'huffman', text: value })

describe('the Huffman editor', () => {
  it('shows a leaf per letter and takes a new text, cleaned', async () => {
    const { user, store } = renderApp('/huffman/build', { huffman: text('abba') })
    await screen.findByRole('group', { name: 'Huffman canvas' })
    expect(within(canvas()).getAllByRole('button', { name: /^Node / })).toHaveLength(2)
    await user.keyboard('n')
    const field = within(inspector()).getByRole('textbox', { name: 'Text' })
    await waitFor(() => expect(field).toHaveFocus())
    await user.clear(field)
    await user.type(field, 'Hello, World!{Enter}')
    expect(selectHuffman(store.getState()).text).toBe('hello world')
    // h e l o ␣ w r d
    expect(within(canvas()).getAllByRole('button', { name: /^Node / })).toHaveLength(8)
  })

  it("shows a selected letter's count and share", async () => {
    const { user } = renderApp('/huffman/build', { huffman: text('abba') })
    await screen.findByRole('group', { name: 'Huffman canvas' })
    await user.click(within(canvas()).getByRole('button', { name: /^Node b/ }))
    expect(within(inspector()).getByText('50 %')).toBeInTheDocument()
  })
})
