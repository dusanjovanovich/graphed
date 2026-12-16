import { useEffect, useRef } from 'react'
import { Languages } from 'lucide-react'

import { Button, ChoiceItems, MenuButton } from '@graphed/ui'
import { changeLocale, localeNames, locales, useLocale } from '@/i18n'
import { focusOn } from '@/lib/focus'
import { m } from '@/paraglide/messages.js'

// Switching re-renders the whole app (LocaleProvider), which replaces this
// button; focus goes back to the new one so keyboard users stay in place.
let refocus = false

// Picks the language. Each name is written in its own language.
export function LocaleMenu() {
  const current = useLocale()
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!refocus) return
    refocus = false
    focusOn(button.current)
  }, [])
  return (
    <MenuButton
      align="end"
      trigger={
        <Button
          ref={button}
          variant="chrome"
          size="sm"
          aria-label={m.topBar_languageCurrent({ language: localeNames[current] })}
        >
          <Languages aria-hidden />
          <span className="max-sm:sr-only">{localeNames[current]}</span>
        </Button>
      }
    >
      <ChoiceItems
        value={current}
        choices={locales.map((locale) => ({
          value: locale,
          label: localeNames[locale],
          lang: locale,
        }))}
        onChange={(locale) => {
          refocus = true
          void changeLocale(locale)
        }}
      />
    </MenuButton>
  )
}
