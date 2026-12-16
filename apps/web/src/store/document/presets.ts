import type { ThunkAction, UnknownAction } from '@reduxjs/toolkit'

import { graphPresets } from '@graphed/engine'

import type { RootState } from '../index'
import { documentLoaded } from './loaded'
import type { DocumentKind } from './slice'

// One of a structure's presets (by id) as its new document: the palette,
// Run's "Use an example" and a note's Try it load them. An unknown id
// loads the structure's first preset. Another structure's presets come
// with its document's module, so they load only when asked for.
async function presetLoaded(kind: DocumentKind, id: string): Promise<UnknownAction> {
  switch (kind) {
    case 'graph': {
      const preset = graphPresets.find((p) => p.id === id) ?? graphPresets[0]!
      return documentLoaded({ kind, structure: preset.build() })
    }
    case 'tree':
      return (await import('../tree')).treePresetLoaded(id)
    case 'heap':
      return (await import('../heap')).heapPresetLoaded(id)
    case 'btree':
      return (await import('../btree')).btreePresetLoaded(id)
    case 'trie':
      return (await import('../trie')).triePresetLoaded(id)
    case 'huffman':
      return (await import('../huffman')).huffmanPresetLoaded(id)
    case 'union-find':
      return (await import('../union-find')).unionFindPresetLoaded(id)
    case 'segment-tree':
      return (await import('../segment-tree')).segmentTreePresetLoaded(id)
  }
}

// Loads a preset into the store. Resolves true once it is in, false when
// its code couldn't load (offline): the document stays as it was, and the
// caller carries on with it.
export const loadPreset =
  (
    kind: DocumentKind,
    id: string,
  ): ThunkAction<Promise<boolean>, RootState, unknown, UnknownAction> =>
  async (dispatch) => {
    try {
      dispatch(await presetLoaded(kind, id))
      return true
    } catch {
      return false
    }
  }
