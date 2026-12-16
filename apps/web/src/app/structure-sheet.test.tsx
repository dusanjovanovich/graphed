import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderApp } from '@/test/render-app'

describe('the structure on a phone', () => {
  it('shows in the bottom bar and switches from a sheet', async () => {
    const { user, router } = renderApp('/tree/build')
    await screen.findByRole('group', { name: 'Tree canvas' })
    // the bottom bar's first item: the structure on screen
    await user.click(screen.getByRole('button', { name: 'Tree' }))
    const sheet = await screen.findByRole('dialog', { name: 'Structures' })
    expect(within(sheet).getByRole('link', { name: 'Tree' })).toHaveAttribute(
      'aria-current',
      'true',
    )
    expect(within(sheet).queryByText(/soon:/)).not.toBeInTheDocument()
    await user.click(within(sheet).getByRole('link', { name: 'Graph' }))
    expect(router.state.location.pathname).toBe('/graph/build')
    expect(screen.queryByRole('dialog', { name: 'Structures' })).not.toBeInTheDocument()
  })
})
