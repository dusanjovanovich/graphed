import { useState } from 'react'
import { Provider } from 'react-redux'

import { RouterProvider } from 'react-router/dom'
import { createBrowserRouter } from 'react-router'

import { routes } from '@/app/routes'
import { focusOnArrival } from '@/lib/focus'
import { LocaleProvider } from '@/i18n'
import { ThemeProvider, TooltipProvider } from '@graphed/ui'
import { CanvasProvider } from '@graphed/viz'
import { makeStore } from '@/store'

// created once: StrictMode runs state initializers twice, and a second
// browser router would keep listening to history
const router = createBrowserRouter(routes)
focusOnArrival(router)

export default function App() {
  const [store] = useState(makeStore)
  return (
    <Provider store={store}>
      <ThemeProvider>
        <TooltipProvider>
          <CanvasProvider>
            <LocaleProvider>
              <RouterProvider router={router} />
            </LocaleProvider>
          </CanvasProvider>
        </TooltipProvider>
      </ThemeProvider>
    </Provider>
  )
}
