import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { heapOf, heapSpec } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { caption, timeline } from '@/test/screen'
import { selectHeap } from '@/store/heap'

const toEnd = async (user: ReturnType<typeof renderApp>['user']) =>
  user.click(within(timeline()).getByRole('button', { name: 'Last step' }))

describe('heaps in Run', () => {
  it('heapifies an array out of order in one click, then takes roots out of it', async () => {
    const { user, store } = renderApp('/heap/run/heap-extract', { heap: heapOf('6 2 9 1') })
    expect(
      await screen.findByText("Some parent comes after its child in the heap's order"),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Heapify it' }))
    await waitFor(() => expect(heapSpec(selectHeap(store.getState()))).toBe('1 2 9 6'))
    await screen.findByRole('group', { name: 'Playback' })
    await toEnd(user)
    expect(caption()).toHaveTextContent('Took 3 keys out')
    await user.click(screen.getByRole('button', { name: 'Use this heap' }))
    await waitFor(() => expect(heapSpec(selectHeap(store.getState()))).toBe('9'))
  })

  it('takes out as many keys as asked, and says so when the heap has fewer', async () => {
    const { user } = renderApp('/heap/run/heap-extract', { heap: heapOf('1 2 9 6') })
    await screen.findByRole('group', { name: 'Playback' })
    const count = () => screen.getByRole('textbox', { name: /How many/ })
    await user.clear(count())
    await user.type(count(), '2{Enter}')
    expect(caption()).toHaveTextContent('Take out number 1 of 2')
    // more than the heap holds: the field keeps it and says the limit
    await user.clear(count())
    await user.type(count(), '999{Enter}')
    expect(count()).toHaveValue('999')
    expect(count()).toBeInvalid()
    expect(count()).toHaveAccessibleDescription('A whole number from 1 to 4.')
    expect(caption()).toHaveTextContent('Take out number 1 of 2')
    // leaving the field goes back to the count the run uses
    await user.tab()
    expect(count()).toHaveValue('2')
  })

  it('sorts with the sorted keys gathering past the heap, and offers no heap to use', async () => {
    const { user } = renderApp('/heap/run/heap-sort', { heap: heapOf('6 2 9 1') })
    await screen.findByRole('group', { name: 'Playback' })
    await toEnd(user)
    expect(caption()).toHaveTextContent('Sorted: largest first')
    const cells = within(screen.getByRole('list', { name: 'Array' })).getAllByRole('listitem')
    // each cell's name: its key and its index
    expect(cells.map((cell) => within(cell).getByText(/, index /).textContent)).toEqual([
      '9, index 0',
      '6, index 1',
      '2, index 2',
      '1, index 3',
    ])
    expect(screen.queryByRole('button', { name: 'Use this heap' })).not.toBeInTheDocument()
  })
})
