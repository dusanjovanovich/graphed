import { describe, expect, it } from 'vitest'

import { renderNote } from './note-frame'
import { STRUCTURES } from './site'

describe('renderNote', () => {
  it('gives a note’s title and HTML', async () => {
    const note = await renderNote('bfs')
    expect(note.title).toBe('Breadth-first search')
    expect(note.html).toContain('<h2')
    expect(note.html).not.toContain('<script')
    expect(note.html).toContain('Time: O(V + E)')
  })

  it('gives a C++ page’s note its headings and text, without the code', async () => {
    const note = await renderNote('cpp-btree')
    expect(note.title).toBe('Build a B-tree in C++')
    expect(note.html).toContain('<h2>Your turn</h2>')
    // the algorithms' headings are named as the app names them
    expect(note.html).toContain('<h3>Insert into a B-tree</h3>')
    expect(note.html).not.toContain('bTreeNode<')
    for (const kind of Object.keys(STRUCTURES))
      expect((await renderNote(`cpp-${kind}`)).html).toContain('<h2')
  })

  it('renders every algorithm’s note', async () => {
    for (const ids of Object.values(STRUCTURES))
      for (const id of ids) expect((await renderNote(id)).html).toContain('<h2')
  })
})
