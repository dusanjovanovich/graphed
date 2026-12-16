export interface Hotkey {
  // KeyboardEvent.key, compared case-insensitively
  key: string
  // ⌘ on Apple platforms, Ctrl elsewhere
  mod?: boolean
  shift?: boolean
}

type KeyInfo = Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'> &
  Partial<Pick<KeyboardEvent, 'code'>>

// The letter a key stands for: the typed one when it's Latin or not a letter
// at all (so AZERTY keeps its own A and its comma, Turkish its ı), the
// physical key when it's a letter of another script (Cyrillic, Greek…), so
// letter shortcuts work whatever layout is on.
function letterOf(event: KeyInfo): string {
  const typed = event.key.toLowerCase()
  if (!/^\p{L}$/u.test(event.key) || /^\p{Script=Latin}$/u.test(event.key)) return typed
  const physical = /^Key([A-Z])$/.exec(event.code ?? '')?.[1]
  return physical ? physical.toLowerCase() : typed
}

const isLetter = (key: string) => /^[a-z]$/i.test(key)

// A one-character symbol shortcut ([, \, +) typed with Alt: German and
// Serbian layouts need AltGr (Ctrl+Alt on Windows) or Option on a Mac for
// these, so Alt counts when it produced exactly that symbol.
const typedWithAlt = (hotkey: Hotkey, event: KeyInfo) =>
  event.altKey &&
  !hotkey.mod &&
  hotkey.key.length === 1 &&
  !isLetter(hotkey.key) &&
  event.key === hotkey.key

export function isApplePlatform(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
  )
}

// Which of ⌘/Ctrl is the mod key here, and whether the other one is held.
// AltGr on Windows reports Ctrl as well; it isn't the mod key then.
function modifiers(event: KeyInfo, apple: boolean, altGr: boolean) {
  const ctrl = event.ctrlKey && !altGr
  return apple ? { mod: event.metaKey, other: ctrl } : { mod: ctrl, other: event.metaKey }
}

export function matchesHotkey(hotkey: Hotkey, event: KeyInfo, apple = isApplePlatform()): boolean {
  const altSymbol = typedWithAlt(hotkey, event)
  if (event.altKey && !altSymbol) return false
  const { mod, other } = modifiers(event, apple, altSymbol && !apple)
  const letter = isLetter(hotkey.key)
  return (
    (letter ? letterOf(event) : event.key.toLowerCase()) === hotkey.key.toLowerCase() &&
    mod === Boolean(hotkey.mod) &&
    !other &&
    // shifted symbols (e.g. "+") arrive with shiftKey set; only letters care
    (!letter || event.shiftKey === Boolean(hotkey.shift))
  )
}

// A shortcut that is one character alone (a letter, a digit, a symbol; not
// Space, an arrow or a named key, and not with ⌘ or Ctrl). Speech input
// types such characters, so an app lets its users turn these off.
export const isCharacterKey = (hotkey: Hotkey): boolean =>
  !hotkey.mod && hotkey.key.length === 1 && hotkey.key !== ' '

// English names for keys without a symbol; apps pass their own translations.
const defaultKeyNames: Readonly<Record<string, string>> = {
  delete: 'Del',
  backspace: '⌫',
  escape: 'Esc',
  arrowleft: '←',
  arrowright: '→',
  arrowup: '↑',
  arrowdown: '↓',
  ' ': 'Space',
  ctrl: 'Ctrl',
  shift: 'Shift',
}

export function formatHotkey(
  hotkey: Hotkey,
  apple = isApplePlatform(),
  names: Readonly<Record<string, string>> = {},
): string {
  const name = (key: string) => names[key] ?? defaultKeyNames[key]
  const key = name(hotkey.key.toLowerCase()) ?? hotkey.key.toUpperCase()
  if (apple) return `${hotkey.shift ? '⇧' : ''}${hotkey.mod ? '⌘' : ''}${key}`
  return [hotkey.mod && name('ctrl'), hotkey.shift && name('shift'), key].filter(Boolean).join('+')
}

// Typing in a field must never trigger shortcuts.
export function isTypingTarget(target: EventTarget | null): boolean {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.getAttribute('contenteditable') === 'true' ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
  )
}

// What a focused control does with a key itself: Space presses a button, a
// switch or a tab not yet selected; Enter also follows a link or presses any
// tab; arrows, Home and End move a slider, tabs or a segmented choice. A
// page-wide shortcut on one of those keys leaves it to the control. Space on
// a link or the selected tab does nothing, so the page keeps it.
const SPACED =
  'button, [role="button"], [role="switch"], [role="checkbox"], [role="tab"], [role^="menuitem"], summary'
const ENTERED = `${SPACED}, a[href]`
const SELECTED_TAB = '[role="tab"][aria-selected="true"]'
const ARROWED = '[role="slider"], [role="tablist"], [role="radiogroup"], [role="menu"]'

export function targetUsesKey({
  key,
  target,
}: Pick<KeyboardEvent, 'key'> & { target: EventTarget | null }): boolean {
  if (typeof Element === 'undefined' || !(target instanceof Element)) return false
  if (key === ' ') return target.closest(SPACED) !== null && target.closest(SELECTED_TAB) === null
  if (key === 'Enter') return target.closest(ENTERED) !== null
  if (key.startsWith('Arrow') || key === 'Home' || key === 'End')
    return target.closest(ARROWED) !== null
  return false
}

export interface Delta {
  dx: number
  dy: number
}

// How far an arrow key moves something, or null for any other key.
export function arrowDelta(key: string, step: number): Delta | null {
  switch (key) {
    case 'ArrowLeft':
      return { dx: -step, dy: 0 }
    case 'ArrowRight':
      return { dx: step, dy: 0 }
    case 'ArrowUp':
      return { dx: 0, dy: -step }
    case 'ArrowDown':
      return { dx: 0, dy: step }
    default:
      return null
  }
}
