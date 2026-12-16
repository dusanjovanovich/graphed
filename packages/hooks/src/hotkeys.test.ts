import { describe, expect, it } from 'vitest'

import {
  arrowDelta,
  formatHotkey,
  isApplePlatform,
  isTypingTarget,
  matchesHotkey,
  targetUsesKey,
} from './hotkeys'

const key = (k: string, mods: Partial<KeyboardEvent> = {}) => ({
  key: k,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...mods,
})

describe('matchesHotkey', () => {
  it('maps mod to ⌘ on Apple platforms and Ctrl elsewhere', () => {
    const undo = { key: 'z', mod: true }
    expect(matchesHotkey(undo, key('z', { metaKey: true }), true)).toBe(true)
    expect(matchesHotkey(undo, key('z', { ctrlKey: true }), true)).toBe(false)
    expect(matchesHotkey(undo, key('z', { ctrlKey: true }), false)).toBe(true)
    expect(matchesHotkey(undo, key('z'), false)).toBe(false)
  })

  it('tells undo from redo by Shift, but ignores Shift on symbols', () => {
    const undo = { key: 'z', mod: true }
    const redo = { key: 'z', mod: true, shift: true }
    const shifted = key('Z', { metaKey: true, shiftKey: true })
    expect(matchesHotkey(undo, shifted, true)).toBe(false)
    expect(matchesHotkey(redo, shifted, true)).toBe(true)
    expect(matchesHotkey({ key: '+' }, key('+', { shiftKey: true }))).toBe(true)
    expect(matchesHotkey({ key: 'n' }, key('n', { altKey: true }))).toBe(false)
    expect(matchesHotkey({ key: 'Escape' }, key('Escape'))).toBe(true)
  })

  it('takes symbols typed with AltGr or Option, as German and Serbian layouts need', () => {
    // German Mac: [ is Option+5; German Windows: \ is AltGr (Ctrl+Alt)+ß
    expect(matchesHotkey({ key: '[' }, key('[', { altKey: true, code: 'Digit5' }), true)).toBe(true)
    expect(
      matchesHotkey(
        { key: '\\' },
        key('\\', { altKey: true, ctrlKey: true, code: 'Minus' }),
        false,
      ),
    ).toBe(true)
    // but Alt never turns a letter or a mod shortcut into another one
    expect(matchesHotkey({ key: 'n' }, key('n', { altKey: true }), false)).toBe(false)
    expect(
      matchesHotkey({ key: '[', mod: true }, key('[', { altKey: true, ctrlKey: true }), false),
    ).toBe(false)
    // and Alt with a symbol it didn't type isn't that symbol
    expect(matchesHotkey({ key: '[' }, key('“', { altKey: true, code: 'Digit5' }), true)).toBe(
      false,
    )
  })
})

describe('formatHotkey', () => {
  it('finds letter shortcuts by their key on a non-Latin layout', () => {
    // Serbian Cyrillic: the Z key types "з"
    const z = {
      key: 'з',
      code: 'KeyZ',
      metaKey: false,
      ctrlKey: true,
      shiftKey: false,
      altKey: false,
    }
    expect(matchesHotkey({ key: 'z', mod: true }, z, false)).toBe(true)
    expect(
      matchesHotkey({ key: 'n' }, { ...z, key: 'т', code: 'KeyN', ctrlKey: false }, false),
    ).toBe(true)
    // a Latin layout goes by the typed letter, wherever the key is (AZERTY)
    const azerty = {
      key: 'a',
      code: 'KeyQ',
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
    }
    expect(matchesHotkey({ key: 'a' }, azerty, false)).toBe(true)
    expect(matchesHotkey({ key: 'q' }, azerty, false)).toBe(false)
    // a Latin letter outside a–z keeps its own meaning (Turkish-F types ı on R)
    expect(matchesHotkey({ key: 'r' }, { ...azerty, key: 'ı', code: 'KeyR' }, false)).toBe(false)
    // and so does a symbol on a letter key (AZERTY types , on M)
    expect(matchesHotkey({ key: 'm' }, { ...azerty, key: ',', code: 'KeyM' }, false)).toBe(false)
  })

  it('formats per platform', () => {
    expect(formatHotkey({ key: 'z', mod: true, shift: true }, true)).toBe('⇧⌘Z')
    expect(formatHotkey({ key: 'z', mod: true, shift: true }, false)).toBe('Ctrl+Shift+Z')
    expect(formatHotkey({ key: 'Delete' }, false)).toBe('Del')
    expect(formatHotkey({ key: ' ' }, true)).toBe('Space')
  })

  it('detects the platform from the user agent', () => {
    expect(typeof isApplePlatform()).toBe('boolean')
  })
})

describe('isTypingTarget', () => {
  it('recognises fields where typing must not trigger shortcuts', () => {
    const editable = document.createElement('div')
    editable.setAttribute('contenteditable', 'true')
    expect(isTypingTarget(document.createElement('input'))).toBe(true)
    expect(isTypingTarget(document.createElement('textarea'))).toBe(true)
    expect(isTypingTarget(document.createElement('select'))).toBe(true)
    expect(isTypingTarget(editable)).toBe(true)
    expect(isTypingTarget(document.createElement('button'))).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
  })
})

describe('arrowDelta', () => {
  it('maps arrow keys to a step and ignores other keys', () => {
    expect(arrowDelta('ArrowLeft', 12)).toEqual({ dx: -12, dy: 0 })
    expect(arrowDelta('ArrowRight', 12)).toEqual({ dx: 12, dy: 0 })
    expect(arrowDelta('ArrowUp', 12)).toEqual({ dx: 0, dy: -12 })
    expect(arrowDelta('ArrowDown', 12)).toEqual({ dx: 0, dy: 12 })
    expect(arrowDelta('Enter', 12)).toBeNull()
  })
})

describe('formatHotkey with translated names', () => {
  it('uses the given key names and falls back to English', () => {
    expect(formatHotkey({ key: 'Delete' }, false, { delete: 'Entf' })).toBe('Entf')
    expect(formatHotkey({ key: 'z', mod: true, shift: true }, false, { ctrl: 'Strg' })).toBe(
      'Strg+Shift+Z',
    )
  })
})

describe('targetUsesKey', () => {
  const on = (html: string, pressed: string) => {
    document.body.innerHTML = html
    const target = document.body.querySelector('[data-target]')
    const uses = targetUsesKey({ key: pressed, target })
    document.body.innerHTML = ''
    return uses
  }

  it('leaves Space and Enter to what they press', () => {
    expect(on('<button data-target></button>', ' ')).toBe(true)
    expect(on('<div role="switch" data-target></div>', ' ')).toBe(true)
    expect(on('<a href="#" data-target></a>', 'Enter')).toBe(true)
    // Space does nothing on a link or on the tab already selected
    expect(on('<a href="#" data-target></a>', ' ')).toBe(false)
    expect(on('<div role="tab" aria-selected="true" data-target></div>', ' ')).toBe(false)
    expect(on('<div role="tab" aria-selected="true" data-target></div>', 'Enter')).toBe(true)
  })

  it('leaves arrows, Home and End to a slider, tabs and a choice', () => {
    expect(on('<div role="slider" data-target></div>', 'ArrowLeft')).toBe(true)
    expect(on('<div role="tablist"><button data-target></button></div>', 'ArrowRight')).toBe(true)
    expect(on('<div role="radiogroup"><button data-target></button></div>', 'End')).toBe(true)
    expect(on('<button data-target></button>', 'ArrowLeft')).toBe(false)
  })

  it('claims no other key, and nothing without a target', () => {
    expect(on('<button data-target></button>', 'n')).toBe(false)
    expect(targetUsesKey({ key: ' ', target: null })).toBe(false)
  })
})
