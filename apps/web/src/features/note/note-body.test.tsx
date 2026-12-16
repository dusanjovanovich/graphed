import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { NoteBody } from './note-body'
import { preloadNote } from './notes'

// a note that fails to load while offline (the file wasn't cached yet)
const network = vi.hoisted(() => ({ offline: true, loads: 0 }))
vi.mock('./notes', async () => {
  const { createResource, useResource } = await import('@/lib/resource')
  const note = () => <p>The idea</p>
  let notes = createResource(async () => note)
  const fresh = () =>
    (notes = createResource(async () => {
      network.loads += 1
      if (network.offline) throw new Error('offline')
      return note
    }))
  fresh()
  const preload = (algorithm: string, locale: string) => notes.preload(`${algorithm}.${locale}`)
  return {
    fresh,
    algorithmNotes: {
      has: () => true,
      get notes() {
        return notes
      },
      retry: (algorithm: string, locale: string) => notes.retry(`${algorithm}.${locale}`),
      preload,
    },
    useNoteIn: (source: { notes: typeof notes }, algorithm: string, locale: string) =>
      useResource(source.notes, `${algorithm}.${locale}`),
    preloadNote: preload,
  }
})

async function showFailedNote() {
  // awaited: the first render suspends on the load
  await act(async () => {
    render(<NoteBody algorithm="bfs" components={{}} placeholder="min-h-40" />)
  })
  return screen.findByText(/couldn't be loaded/)
}

describe('a note that fails to load', () => {
  beforeEach(async () => {
    network.offline = true
    network.loads = 0
    // a cache of its own for each test
    const mocked = (await import('./notes')) as unknown as { fresh: () => void }
    mocked.fresh()
  })

  it('says so, without loading again on its own, and loads on Try again', async () => {
    await showFailedNote()
    // re-renders read the failure; they don't start new loads
    expect(network.loads).toBe(1)
    network.offline = false
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    })
    expect(await screen.findByText('The idea')).toBeInTheDocument()
    expect(network.loads).toBe(2)
  })

  it('shows the note when a later visit loads it, without Try again', async () => {
    await showFailedNote()
    network.offline = false
    // what the Learn loader or a hover does on the next visit
    await act(async () => {
      await preloadNote('bfs', 'en')
    })
    expect(await screen.findByText('The idea')).toBeInTheDocument()
  })

  it('announces the failure and keeps focus on Try again when it fails again', async () => {
    const hint = await showFailedNote()
    expect(hint.closest('output')).not.toBeNull()
    const retry = screen.getByRole('button', { name: 'Try again' })
    await act(async () => {
      await userEvent.click(retry)
    })
    expect(network.loads).toBe(2)
    expect(screen.getByRole('button', { name: 'Try again' })).toHaveFocus()
  })
})
