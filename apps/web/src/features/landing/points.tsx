import type { LucideIcon } from 'lucide-react'

export interface Point {
  icon: LucideIcon
  term: string
  body: string
}

// Three short points under a node's paragraph: an icon, a word in bold and
// a few words more. A list, read in order, not a table to scan.
export function Points({ points }: { points: readonly Point[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {points.map(({ icon: Icon, term, body }) => (
        <li key={term} className="flex gap-3 text-body leading-relaxed">
          <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-indicator" />
          <p>
            <strong className="font-semibold text-foreground">{term}</strong>{' '}
            <span className="text-muted-foreground">{body}</span>
          </p>
        </li>
      ))}
    </ul>
  )
}
