import { useEffect, useEffectEvent } from 'react'

import { isCharacterKey, isTypingTarget, matchesHotkey, type Hotkey } from './hotkeys'

export interface HotkeysOptions {
  // also fire while focus is in a text field (default: false)
  whileTyping?: boolean | undefined
  // also fire while focus is inside a dialog, an open menu or a list
  // (default: false, so a page's keys don't act behind a modal, and a letter
  // typed to find a menu item isn't also the page's shortcut)
  inDialogs?: boolean | undefined
  // events to leave alone (not matched, not prevented)
  skip?: ((event: KeyboardEvent) => boolean) | undefined
  enabled?: boolean | undefined
  // also act on shortcuts that are one character alone (default: true); an
  // app turns this off for people whose speech input types such characters
  characterKeys?: boolean | undefined
}

// One keydown listener for a list of items that each have hotkeys (e.g. a
// command registry). The first item with a matching hotkey wins; its event
// is prevented. Already-prevented events are ignored.
export function useHotkeys<T>(
  items: readonly T[],
  hotkeysOf: (item: T) => readonly Hotkey[] | undefined,
  onMatch: (item: T, event: KeyboardEvent) => void,
  {
    whileTyping = false,
    inDialogs = false,
    skip,
    enabled = true,
    characterKeys = true,
  }: HotkeysOptions = {},
): void {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented) return
    if (!whileTyping && isTypingTarget(event.target)) return
    if (!inDialogs && isInDialog(event.target)) return
    if (skip?.(event)) return
    const item = items.find((candidate) =>
      hotkeysOf(candidate)?.some(
        (hotkey) => (characterKeys || !isCharacterKey(hotkey)) && matchesHotkey(hotkey, event),
      ),
    )
    if (item === undefined) return
    event.preventDefault()
    onMatch(item, event)
  })

  useEffect(() => {
    if (!enabled) return undefined
    const listener = (event: KeyboardEvent) => onKeyDown(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [enabled])
}

// a menu that is closing (data-state="closed") has given its typing back
const OVERLAYS =
  '[role="dialog"], [role="alertdialog"], [role="listbox"], [role="menu"]:not([data-state="closed"])'

function isInDialog(target: EventTarget | null): boolean {
  if (typeof Element === 'undefined' || !(target instanceof Element)) return false
  return target.closest(OVERLAYS) !== null
}
