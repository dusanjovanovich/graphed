import { formatHotkey, type Hotkey } from '@graphed/hooks'
import { m } from '@/paraglide/messages.js'

// Key names in the current language, for tooltips and buttons.
export function hotkeyLabel(hotkey: Hotkey): string {
  return formatHotkey(hotkey, undefined, {
    delete: m.key_delete(),
    backspace: m.key_backspace(),
    escape: m.key_escape(),
    ' ': m.key_space(),
    ctrl: m.key_ctrl(),
    shift: m.key_shift(),
    home: m.key_home(),
    end: m.key_end(),
  })
}
