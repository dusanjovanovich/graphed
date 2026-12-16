import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App.tsx'
import { installLocale } from './i18n'
import { registerServiceWorker, watchInstall } from './pwa'
import './index.css'

// before the first render: message functions read the locale directly
installLocale()

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

// Errors stay on this device: the console, with the component stack
// (there is no tracking). Caught ones also show the route's error view.
const report = (kind: string) => (error: unknown, info: { componentStack?: string | undefined }) =>
  console.error(`${kind} error`, error, info.componentStack)

createRoot(root, {
  onUncaughtError: report('Uncaught'),
  onCaughtError: report('Caught'),
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// the browser's offer to install the app is kept for the palette
watchInstall()

// offline support; failures only cost offline use
registerServiceWorker().catch((error: unknown) =>
  console.warn('Service worker not registered', error),
)
