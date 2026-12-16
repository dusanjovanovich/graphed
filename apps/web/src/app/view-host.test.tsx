import { act, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderApp } from '@/test/render-app'

describe('view host', () => {
  it('keeps a hidden view on the structure it showed', async () => {
    const { router } = renderApp('/graph/run/bfs')
    const heading = await screen.findByRole('heading', {
      level: 1,
      name: /^Breadth-first search, step by step$/,
    })
    await act(() => router.navigate('/tree/build'))
    await screen.findByRole('heading', { level: 1, name: /^Build a binary tree$/ })
    expect(screen.queryByRole('heading', { name: 'Something went wrong', hidden: true })).toBeNull()
    // the graph's Run is still mounted, hidden
    expect(heading).toBeInTheDocument()
    expect(heading).not.toBeVisible()
  })
})
