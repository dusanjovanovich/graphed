import core from '@/paraglide/catalogs/core.js'

import { registerEngineTexts } from './engine-text'

// core and structure texts (presets, requirements, aux labels): Build needs
// them, so they ship with the initial JS
registerEngineTexts(core)

export { engineMessage, engineText } from './engine-text'
export { hotkeyLabel } from './hotkeys'
export {
  addLocalePreparer,
  changeLocale,
  getLocale,
  installLocale,
  localeNames,
  locales,
} from './locale'
export { LocaleProvider } from './locale-provider'
export { useLocale } from './use-locale'
