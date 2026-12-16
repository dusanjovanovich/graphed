import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

import { createSafeStorage, forgetKept } from '@graphed/hooks'
import { changeLocale, installLocale } from '@/i18n'
import { loadAllAlgorithmTexts } from '@/i18n/algorithm-texts'
import { loadAllAlgorithms } from '@/lib/algorithms'
import { structureKinds } from '@/routing'
import { loadDocument } from '@/store/document'

// Views and notes load on demand, as in the app. Under a full, parallel
// coverage run that can take more than Testing Library's default second.
configure({ asyncUtilTimeout: 5000 })

// English, kept in memory, so tests never see a stored language
installLocale(createSafeStorage(() => undefined))
// component tests render Run and Learn views without their route modules
// and every structure's document, as the views that load them would add it
await Promise.all([
  loadAllAlgorithmTexts(),
  loadAllAlgorithms(),
  ...structureKinds.map(loadDocument),
])

// jsdom lacks a few browser APIs that Radix and the canvas touch.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.setPointerCapture ??= () => {}
Element.prototype.releasePointerCapture ??= () => {}
Element.prototype.scrollIntoView ??= () => {}
Element.prototype.scrollTo ??= () => {}

afterEach(async () => {
  cleanup()
  forgetKept()
  await changeLocale('en')
  try {
    localStorage.clear()
  } catch {
    // storage may be unavailable
  }
})
