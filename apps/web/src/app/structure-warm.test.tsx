import { act, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderApp } from '@/test/render-app'

const warmRun = vi.hoisted(() => vi.fn((_kind: string) => Promise.resolve([])))
vi.mock('@/features/run', async (original) => ({
  ...(await original<object>()),
  warmParts: warmRun,
}))

describe('structure links', () => {
  it("start loading the structure's Run parts when focused from Run", async () => {
    renderApp('/graph/run/bfs')
    const rail = await screen.findByRole('navigation', { name: 'Structures' })
    const heap = within(rail).getByRole('link', { name: 'Heap' })
    act(() => heap.focus())
    await vi.waitFor(() => expect(warmRun).toHaveBeenCalledWith('heap'))
  })
})
