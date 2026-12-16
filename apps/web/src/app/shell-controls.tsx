import { ThemeMenu } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'

import { LocaleMenu } from './locale-menu'

// The language and theme menus, in the app's top bar and on the landing page.
export function ShellControls() {
  return (
    <>
      <LocaleMenu />
      <ThemeMenu
        variant="chrome"
        labels={{
          menu: m.topBar_theme_menu(),
          current: (theme) => m.topBar_theme_current({ theme }),
          dark: m.topBar_theme_dark(),
          light: m.topBar_theme_light(),
          system: m.topBar_theme_system(),
        }}
      />
    </>
  )
}
