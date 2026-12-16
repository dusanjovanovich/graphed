import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderApp } from '@/test/render-app'

describe('language menu', () => {
  it('lists every language in itself and switches', async () => {
    const { user } = renderApp()
    await user.click(screen.getByRole('button', { name: /^Language: English/ }))
    await user.click(await screen.findByRole('menuitemradio', { name: 'Deutsch' }))
    expect(await screen.findByRole('button', { name: /^Sprache: Deutsch/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Knoten hinzufügen' })).toBeInTheDocument()
    // focus returns to the (new) language button
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Sprache: Deutsch/ })).toHaveFocus(),
    )
  })
})
