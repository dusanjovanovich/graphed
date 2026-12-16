import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Waypoints } from 'lucide-react'

import { m } from '@/paraglide/messages.js'
import { REPO_URL, WORDMARK } from '@/lib/project'
import { defaultStructure, paths, structureKinds } from '@/routing'

import { landingStructures } from './structures'

// a link in the footer: tall enough to tap on a phone, a line apart on wide
// screens
const LINK =
  'focus-ring inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground md:min-h-0 md:py-1'

// One column of links, named by its label (a list a screen reader can
// jump to, not a heading: the page's headings are its nodes).
function Column({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <nav aria-labelledby={id} className="flex flex-col gap-2">
      <p id={id} className="text-label font-semibold text-foreground">
        {label}
      </p>
      <ul className="flex flex-col text-body md:gap-1">{children}</ul>
    </nav>
  )
}

// The page's foot, where the walk ends: the name and what it promises,
// the language and theme menus again, and a map of the app: every
// structure's editor and the three views.
export function SiteFooter({ controls }: { controls: ReactNode }) {
  const views = [
    { to: paths.build(defaultStructure), label: m.rail_build() },
    { to: paths.run(defaultStructure), label: m.rail_run() },
    { to: paths.learn(defaultStructure), label: m.rail_learn() },
  ]
  return (
    <footer className="border-t border-border-subtle bg-surface-1">
      {/* design-allow: the brand column a little wider than the link columns */}
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))] md:px-8">
        <div className="flex flex-col gap-4">
          <span className="flex items-center gap-2 text-foreground">
            <Waypoints aria-hidden className="size-5 text-indicator" />
            <span className="font-heading text-subtitle font-semibold tracking-tight">
              {WORDMARK}
            </span>
          </span>
          <p className="max-w-read text-body text-muted-foreground">
            {m.landing_heroLine1()} {m.landing_heroLine2()}
          </p>
          <p className="font-mono text-caption text-muted-foreground">{m.landing_footerFree()}</p>
          {REPO_URL && (
            <a href={REPO_URL} className={LINK}>
              {m.landing_openCode()}
            </a>
          )}
          <div className="-ml-2 flex items-center gap-1">{controls}</div>
        </div>
        <Column id="footer-structures" label={m.structures_label()}>
          {structureKinds.map((kind) => (
            <li key={kind}>
              <Link to={paths.build(kind)} className={LINK}>
                {landingStructures[kind].label()}
              </Link>
            </li>
          ))}
        </Column>
        <Column id="footer-views" label={m.landing_footerViews()}>
          {views.map((view) => (
            <li key={view.to}>
              <Link to={view.to} className={LINK}>
                {view.label}
              </Link>
            </li>
          ))}
        </Column>
      </div>
    </footer>
  )
}
