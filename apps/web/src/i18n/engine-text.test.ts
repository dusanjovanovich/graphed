import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { el, msgRef } from '@graphed/engine'

import { loadAllAlgorithmTexts } from './algorithm-texts'
import { engineMessage, engineText, registerEngineTexts } from './engine-text'
import core from '@/paraglide/catalogs/core.js'
import { getLocale, overwriteGetLocale } from '@/paraglide/runtime.js'

describe('engine texts', () => {
  beforeAll(async () => {
    registerEngineTexts(core)
    await loadAllAlgorithmTexts()
  })

  it('renders engine keys with parameters, element names and nested messages', () => {
    expect(engineText('bfs_name')).toBe('Breadth-first search')
    expect(engineMessage({ key: 'bfs_dequeue', params: { node: el('n1') } }, () => 'A')).toBe(
      'Dequeue A',
    )
    expect(engineText('engine_option_invalid', { option: msgRef('graph_option_start') })).toBe(
      'Start node: no valid value',
    )
  })

  it('falls back to the id without a namer, and to the key without a text', () => {
    expect(engineText('bfs_dequeue', { node: el('n7') })).toBe('Dequeue n7')
    expect(engineText('no_such_key')).toBe('no_such_key')
  })

  it('knows only the texts registered so far', () => {
    expect(engineText('later_key')).toBe('later_key')
    registerEngineTexts({ later_key: () => 'Later', not_a_message: 'skipped' })
    expect(engineText('later_key')).toBe('Later')
    expect(engineText('not_a_message')).toBe('not_a_message')
  })

  describe('texts with a count', () => {
    const original = getLocale()
    afterEach(() => overwriteGetLocale(() => original))
    const inLocale = (locale: 'en' | 'sr-Latn') => overwriteGetLocale(() => locale)

    it('reads the singular and the plural in English', () => {
      inLocale('en')
      expect(engineText('uf-find_done', { count: 1 })).toBe('Found the set of 1 element')
      expect(engineText('uf-find_done', { count: 3 })).toBe('Found the sets of 3 elements')
      expect(engineText('bst-insert_done', { count: 1, total: 1 })).toBe('Inserted 1 of 1 key')
    })

    it('reads one, few and other in Serbian', () => {
      inLocale('sr-Latn')
      expect(engineText('topo_decrement', { edge: 'A→B', node: 'C', count: 1 })).toBe(
        'Ukloni A→B: C ima još 1 ulazna grana',
      )
      expect(engineText('topo_decrement', { edge: 'A→B', node: 'C', count: 2 })).toBe(
        'Ukloni A→B: C ima još 2 ulazne grane',
      )
      expect(engineText('topo_decrement', { edge: 'A→B', node: 'C', count: 5 })).toBe(
        'Ukloni A→B: C ima još 5 ulaznih grana',
      )
    })

    it('picks a form for each of two counts', () => {
      inLocale('en')
      expect(engineText('uf-union_done', { joined: 1, total: 1, sets: 1 })).toBe(
        'Joined 1 of 1 pair: 1 set now',
      )
      expect(engineText('uf-union_done', { joined: 2, total: 4, sets: 2 })).toBe(
        'Joined 2 of 4 pairs: 2 sets now',
      )
    })
  })
})
