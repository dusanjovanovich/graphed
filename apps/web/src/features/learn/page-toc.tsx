import type { Section } from '@graphed/hooks'
import { cn, Heading } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'

// "On this page": the page's sections, the one being read marked. A
// sub-section (an h3 under an h2) is indented under its section.
export function PageToc({
  entries,
  active,
}: {
  entries: readonly Section[]
  active: string | null
}) {
  if (entries.length === 0) return null
  const top = Math.min(...entries.map((entry) => entry.level))
  return (
    <nav aria-label={m.learn_onThisPage()} className="flex flex-col gap-stack">
      <Heading level={2} eyebrow>
        {m.learn_onThisPage()}
      </Heading>
      <ul className="flex flex-col border-l border-border-subtle">
        {entries.map((entry) => (
          <li key={entry.id}>
            <a
              href={`#${entry.id}`}
              aria-current={entry.id === active ? 'location' : undefined}
              data-level={entry.level}
              className={cn(
                '-ml-px block border-l-2 border-transparent py-1 pl-3 text-label text-muted-foreground focus-ring transition-colors duration-(--duration-fast) hover:text-foreground',
                entry.level > top && 'pl-6',
                entry.id === active && 'border-indicator text-foreground',
              )}
            >
              {entry.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
