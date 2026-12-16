import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { useMediaQuery } from './use-media-query'
import { useLocalStorage } from './use-storage'

// Server rendering uses the server snapshots: defaults, never storage.
describe('server rendering', () => {
  it('renders defaults without touching browser APIs', () => {
    localStorage.setItem('k', '"stored"')
    function Probe() {
      const [value] = useLocalStorage('k', 'default')
      const wide = useMediaQuery('(min-width: 1px)', true)
      return (
        <p>
          {value}:{String(wide)}
        </p>
      )
    }
    expect(renderToString(<Probe />)).toBe('<p>default<!-- -->:<!-- -->true</p>')
    localStorage.clear()
  })
})
