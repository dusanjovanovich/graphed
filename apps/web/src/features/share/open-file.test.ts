import { describe, expect, it } from 'vitest'

import { IMPORT_LIMITS, treeOf } from '@graphed/engine'
import { documentLoaded } from '@/store/document'

import { toFile } from './file'
import { openFile } from './link'

describe('opening a file', () => {
  it('opens the structure the file holds, like a link', async () => {
    const document = { kind: 'tree' as const, structure: treeOf('8(4,12)') }
    const opened = await openFile(toFile({ document, positions: new Map(), run: undefined }))
    expect(opened).toMatchObject({ ok: true, structure: 'tree' })
    expect(opened.ok && opened.actions[0]).toEqual(documentLoaded(document))
  })

  it('refuses text that is not a Graphed file', async () => {
    expect(await openFile('not json')).toEqual({ ok: false, reason: 'corrupt' })
  })

  it('refuses a file over the size limit', async () => {
    expect(await openFile(' '.repeat(IMPORT_LIMITS.chars + 1))).toEqual({
      ok: false,
      reason: 'tooLarge',
    })
  })
})
