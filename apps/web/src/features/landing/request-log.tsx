import { useSyncExternalStore, type CSSProperties } from 'react'

import { m } from '@/paraglide/messages.js'

// What the page loaded, as the browser recorded it (the Performance API):
// the page itself, then every script, style, font and picture. Kept in
// one place and read through useSyncExternalStore, so the log grows as the
// page loads more.
interface Request {
  path: string
  origin: string
}

let requests: readonly Request[] = []

function read(): readonly Request[] {
  if (typeof performance === 'undefined') return []
  return (
    performance
      .getEntriesByType('navigation')
      .concat(performance.getEntriesByType('resource'))
      .flatMap((entry) => {
        const url = new URL(entry.name, location.href)
        return url.protocol.startsWith('http') ? [{ path: url.pathname, origin: url.origin }] : []
      })
      // a file fetched twice (a preload, then the import) is one line
      .filter((r, i, all) => all.findIndex((o) => o.origin + o.path === r.origin + r.path) === i)
  )
}

function subscribe(changed: () => void) {
  const update = () => {
    requests = read()
    changed()
  }
  update()
  if (typeof PerformanceObserver === 'undefined') return () => {}
  const observer = new PerformanceObserver(update)
  observer.observe({ type: 'resource', buffered: true })
  return () => observer.disconnect()
}

const SHOWN = 5
const line = (i: number): CSSProperties => ({ animationDelay: `${i * 90}ms` })
const dots =
  'flex-1 overflow-hidden whitespace-nowrap text-border-strong after:content-["……………………………………………………"]'

// The principles, shown instead of claimed: every request this page made,
// and where each one went; whether any other server was asked; whether a
// cookie was set. A reader can check the same in their browser's tools.
export function RequestLog() {
  const all = useSyncExternalStore(
    subscribe,
    () => requests,
    () => requests,
  )
  const host = typeof location === 'undefined' ? '' : location.host
  const own = typeof location === 'undefined' ? '' : location.origin
  const others = [
    ...new Set(all.filter((r) => r.origin !== own).map((r) => new URL(r.origin).host)),
  ]
  const cookies =
    typeof document === 'undefined' || document.cookie === ''
      ? 0
      : document.cookie.split(';').length
  const facts: [string, string][] = [
    [m.landing_logOther(), others.length === 0 ? m.landing_logNone() : others.join(', ')],
    [m.landing_logCookies(), cookies === 0 ? m.landing_logNone() : String(cookies)],
    [m.landing_logStored(), m.landing_logInBrowser()],
  ]
  return (
    <figure
      aria-label={m.landing_logLabel()}
      className="overflow-hidden border border-border-subtle bg-surface-2 font-mono text-caption leading-relaxed"
    >
      <figcaption className="border-b border-border-subtle px-4 py-2 text-foreground">
        <span className="text-accent-flame">$</span> {m.landing_logTitle()}
      </figcaption>
      <ol className="flex flex-col px-4 py-3">
        {/* each line slides in, without a fade: text keeps its contrast at
            every moment (axe checks it mid-animation) */}
        {all.slice(0, SHOWN).map((request, i) => (
          <li
            key={request.origin + request.path}
            style={line(i)}
            className="flex gap-3 motion-safe:animate-in motion-safe:fill-mode-backwards motion-safe:slide-in-from-left-2"
          >
            <span className="text-muted-foreground">{m.landing_logMethod()}</span>
            <span className="min-w-0 flex-1 truncate text-foreground">{request.path}</span>
            <span className={request.origin === own ? 'text-success' : 'text-destructive'}>
              {request.origin === own
                ? m.landing_logOwnHost({ host })
                : new URL(request.origin).host}
            </span>
          </li>
        ))}
        <li className="mt-1 text-muted-foreground" style={line(SHOWN)}>
          {m.landing_logRequests({ count: String(all.length), host })}
        </li>
      </ol>
      <dl className="flex flex-col border-t border-border-subtle px-4 py-3">
        {facts.map(([term, value], i) => (
          <div
            key={term}
            style={line(SHOWN + 1 + i)}
            className="flex items-baseline gap-2 motion-safe:animate-in motion-safe:fill-mode-backwards motion-safe:slide-in-from-left-2"
          >
            <dt className="text-muted-foreground">{term}</dt>
            <span aria-hidden className={dots} />
            <dd className="text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </figure>
  )
}
