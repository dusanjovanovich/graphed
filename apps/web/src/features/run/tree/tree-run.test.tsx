import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { bstOf, treeSpec } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { caption, pane, timeline } from '@/test/screen'
import { selectTree } from '@/store/tree'

async function openTreeRun(path: string, keys = '8 4 12 2 6') {
  const app = renderApp(path, { tree: bstOf(keys) })
  await screen.findByRole('group', { name: 'Playback' })
  return app
}

const toEnd = async (user: ReturnType<typeof renderApp>['user']) =>
  user.click(within(timeline()).getByRole('button', { name: 'Last step' }))
const next = async (user: ReturnType<typeof renderApp>['user']) =>
  user.click(within(timeline()).getByRole('button', { name: 'Next step' }))

describe('trees in Run', () => {
  it('walks a tree in order, naming nodes by their keys', async () => {
    const { user } = await openTreeRun('/tree/run/inorder')
    expect(caption()).toHaveTextContent('Start at the root, 8')
    await toEnd(user)
    expect(caption()).toHaveTextContent('Output every node (5)')
    expect(within(pane()).getByText('2')).toBeInTheDocument()
  })

  it('runs the keys typed in, says what each step added, and uses the tree it ends with', async () => {
    const { user, store } = await openTreeRun('/tree/run/bst-insert', '8 4 12')
    const keys = screen.getByRole('textbox', { name: /Keys/ })
    await user.clear(keys)
    await user.type(keys, '6 14{Enter}')
    // from "Insert 6": compare with 8, compare with 4, put it in place
    for (let i = 0; i < 3; i++) await next(user)
    expect(caption()).toHaveTextContent('Put 6 right of 4')
    expect(within(pane()).getByText('Added: 6')).toBeInTheDocument()
    await toEnd(user)
    expect(caption()).toHaveTextContent('Inserted 2 of 2 keys')
    await user.click(screen.getByRole('button', { name: 'Use this tree' }))
    await waitFor(() => expect(treeSpec(selectTree(store.getState()))).toBe('8(4(,6),12(,14))'))
  })

  it('shows the keys as they run, keeps the step for the same keys, and drops a draft on another algorithm', async () => {
    const { user, router } = await openTreeRun('/tree/run/bst-insert', '8 4 12')
    const keys = () => screen.getByRole('textbox', { name: /Keys/ })
    await user.clear(keys())
    await user.type(keys(), '6,  14{Enter}')
    expect(keys()).toHaveValue('6 14')
    await next(user)
    const step = caption().textContent
    // the same keys, typed another way: nothing to run again
    await user.clear(keys())
    await user.type(keys(), ' 6 14 {Enter}')
    expect(caption().textContent).toBe(step)
    expect(keys()).toHaveValue('6 14')
    // a half-typed list stays with its algorithm
    await user.clear(keys())
    await user.type(keys(), '99')
    await act(() => router.navigate('/tree/run/avl-insert'))
    await waitFor(() => expect(keys()).not.toHaveValue('99'))
  })

  it('keeps text it cannot read and says why, until Escape brings the keys back', async () => {
    const { user } = await openTreeRun('/tree/run/bst-insert', '8 4 12')
    const keys = () => screen.getByRole('textbox', { name: /Keys/ })
    const before = keys().getAttribute('value')
    const step = caption().textContent
    await user.clear(keys())
    await user.type(keys(), 'abc{Enter}')
    // the text stays, with the reason beside it, and the run is as it was
    expect(keys()).toHaveValue('abc')
    expect(keys()).toBeInvalid()
    expect(keys()).toHaveAccessibleDescription(/whole numbers between/)
    expect(caption().textContent).toBe(step)
    await user.keyboard('{Escape}')
    expect(keys()).toHaveValue(before)
    expect(keys()).toBeValid()
    expect(keys()).not.toHaveAccessibleDescription()
  })

  it('says why a search-tree algorithm cannot run on a tree out of order', async () => {
    const app = renderApp('/tree/run/bst-search', { tree: bstOf('5') })
    await screen.findByRole('group', { name: 'Playback' })
    const { treeOf } = await import('@graphed/engine')
    const { treeLoaded } = await import('@/store/tree')
    app.store.dispatch(treeLoaded(treeOf('5(9,)')))
    expect(await screen.findByText("The keys aren't in search-tree order")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /example/ })).toBeInTheDocument()
  })

  it('rebuilds a lopsided tree as an AVL tree in one click, then rotates as it inserts', async () => {
    const { user, store } = renderApp('/tree/run/avl-insert', { tree: bstOf('1 2 3') })
    expect(
      await screen.findByText("Some node's subtrees differ in height by more than one"),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Rebuild as an AVL tree' }))
    await waitFor(() => expect(treeSpec(selectTree(store.getState()))).toBe('2(1,3)'))
    await screen.findByRole('group', { name: 'Playback' })
    await toEnd(user)
    expect(caption()).toHaveTextContent('Inserted 3 of 3 keys, balanced')
    await user.click(screen.getByRole('button', { name: 'Use this tree' }))
    await waitFor(() => expect(treeSpec(selectTree(store.getState()))).toBe('4(2(1,3),5(,6))'))
  })

  it('colours a plain search tree as a red-black tree in one click, and keeps the colours it ends with', async () => {
    const { user, store } = renderApp('/tree/run/rb-insert', { tree: bstOf('5 3 8') })
    expect(await screen.findByText('The colours break the red-black rules')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Rebuild as a red-black tree' }))
    await waitFor(() => expect(treeSpec(selectTree(store.getState()))).toBe('5b(3r,8r)'))
    await screen.findByRole('group', { name: 'Playback' })
    await toEnd(user)
    expect(caption()).toHaveTextContent('Inserted 3 of 3 keys; the rules hold')
    await user.click(screen.getByRole('button', { name: 'Use this tree' }))
    await waitFor(() =>
      expect(treeSpec(selectTree(store.getState()))).toBe('5b(3b,9r(8b,10b(,11r)))'),
    )
  })
})
