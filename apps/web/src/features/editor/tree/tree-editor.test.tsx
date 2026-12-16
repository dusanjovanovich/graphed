import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { bstFromKeys, bstOf, treeSpec, type BinaryTree } from '@graphed/engine'
import { renderApp } from '@/test/render-app'
import { selectGraph } from '@/store/document'
import { selectTree } from '@/store/tree'

const canvas = () => screen.getByRole('group', { name: 'Tree canvas' })
const node = (key: number) =>
  within(canvas()).getByRole('button', { name: new RegExp(`^Node ${key}\\b`) })
const toolbar = () => screen.getByRole('group', { name: 'Commands' })
const command = (name: string) => within(toolbar()).getByRole('button', { name })
const inspector = () => screen.getByRole('complementary')

// the tree's Build, once its editor (which loads with the route) is there
async function openTree(tree?: BinaryTree) {
  const app = renderApp('/tree/build', tree ? { tree } : {})
  await screen.findByRole('group', { name: 'Tree canvas' })
  return app
}

describe('the tree editor', () => {
  it('starts from a small search tree and says what it is', async () => {
    renderApp('/tree/build')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Build a binary tree' }),
    ).toBeInTheDocument()
    expect(within(canvas()).getAllByRole('button', { name: /^Node / })).toHaveLength(7)
    expect(within(inspector()).getByText('Yes: the keys are in search order')).toBeInTheDocument()
  })

  it('adds a child in an empty slot, with a key that keeps search order, then edits it', async () => {
    const { user, store } = await openTree(bstOf('8 4 12'))
    await user.click(node(4))
    // 4's empty slots show; the right one takes a key between 4 and 8
    await user.click(within(canvas()).getByRole('button', { name: 'Add a right child under 4' }))
    const field = await screen.findByRole('textbox', { name: 'Key of node 6' })
    await user.clear(field)
    await user.type(field, '7{Enter}')
    expect(treeSpec(selectTree(store.getState()))).toBe('8(4(,7),12)')
    // L adds a left child under the new node, which is selected
    await user.keyboard('{Escape}')
    await user.click(node(7))
    await user.keyboard('l')
    await user.keyboard('{Enter}')
    expect(treeSpec(selectTree(store.getState()))).toBe('8(4(,7(5,)),12)')
  })

  it('deletes a subtree, and undo brings it back without touching the graph', async () => {
    const { user, store } = await openTree(bstOf('8 4 12 2 6'))
    const graph = selectGraph(store.getState())
    await user.click(node(4))
    await user.keyboard('{Delete}')
    expect(treeSpec(selectTree(store.getState()))).toBe('8(,12)')
    await user.click(command('Undo'))
    expect(treeSpec(selectTree(store.getState()))).toBe('8(4(2,6),12)')
    expect(selectGraph(store.getState())).toBe(graph)
  })

  it('builds a search tree from typed keys', async () => {
    const { user, store } = await openTree()
    await user.click(command('From keys'))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Keys'), '5 3 8 1')
    await user.click(within(dialog).getByRole('button', { name: 'Build' }))
    expect(treeSpec(selectTree(store.getState()))).toBe('5(3(1,),8)')
  })

  it('colours and rotates the selected node, each one undo', async () => {
    const { user, store } = await openTree(bstOf('8 4 12 2'))
    await user.click(node(8))
    // C moves the colour on: none, red, black
    await user.keyboard('c')
    expect(within(canvas()).getByRole('button', { name: 'Node 8, red' })).toBeInTheDocument()
    await user.keyboard('c')
    expect(treeSpec(selectTree(store.getState()))).toBe('8b(4(2,),12)')
    expect(within(inspector()).getByText('Black')).toBeInTheDocument()
    expect(within(inspector()).getByText('−1')).toBeInTheDocument()
    // ] turns right at 8: 4 moves up, 8 keeps its colour
    await user.click(command('Rotate right'))
    expect(treeSpec(selectTree(store.getState()))).toBe('4(2,8b(,12))')
    expect(command('Rotate right')).toBeDisabled()
    // [ at 4, now the root, turns it back
    await user.click(node(4))
    await user.keyboard('[[')
    expect(treeSpec(selectTree(store.getState()))).toBe('8b(4(2,),12)')
    expect(within(inspector()).getByText('No: the colours break a rule')).toBeInTheDocument()
    await user.click(command('Undo'))
    expect(treeSpec(selectTree(store.getState()))).toBe('4(2,8b(,12))')
  })

  it('says when it is full: no slots, no add commands, and why', async () => {
    const keys = Array.from({ length: 64 }, (_, i) => i + 1)
    const { user } = await openTree(bstFromKeys(keys))
    await user.click(node(64))
    expect(command('Add left child')).toBeDisabled()
    expect(command('Add right child')).toBeDisabled()
    expect(within(canvas()).queryByRole('button', { name: /^Add a (left|right) child/ })).toBeNull()
    expect(
      within(inspector()).getByText('This tree is full: 64 nodes at most.'),
    ).toBeInTheDocument()
  })

  it('loads a random tree on Shift+R', async () => {
    const { user, store } = await openTree(bstOf('5'))
    await user.keyboard('{Shift>}r{/Shift}')
    expect(treeSpec(selectTree(store.getState()))).not.toBe(treeSpec(bstOf('5')))
  })
})
