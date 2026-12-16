import { DisplayHeading, Lead } from '@graphed/ui'
import { NodeSwatch } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'

import { columnsLayout, type Columns } from './card-columns'

// What comes next, in the order it's planned: the walk's frontier, each
// item a disc in the canvas's frontier look on a dashed line, not yet
// reached. Beside its paragraph in the world, under it on the spine.
export function NextCard({ columns }: { columns?: Columns | undefined }) {
  const items = [
    { term: m.landing_nextPaths(), body: m.landing_nextPathsBody() },
    { term: m.landing_nextFlows(), body: m.landing_nextFlowsBody() },
    { term: m.landing_nextCompare(), body: m.landing_nextCompareBody() },
  ]
  return (
    <div {...columnsLayout(columns)}>
      <div className="flex flex-col gap-5">
        <DisplayHeading id="next-title" size={3}>
          {m.landing_nextTitle()}
        </DisplayHeading>
        <Lead>{m.landing_nextBody()}</Lead>
      </div>
      <ol className="flex flex-col">
        {items.map(({ term, body }, i) => (
          // design-allow: the disc column beside the words
          <li key={term} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4">
            {/* the disc, and a dashed line on to the next */}
            <div aria-hidden className="flex flex-col items-center">
              <NodeSwatch look="frontier" className="size-8" />
              {i < items.length - 1 && (
                <div className="w-0 flex-1 border-l-2 border-dashed border-edge" />
              )}
            </div>
            <p className="flex flex-col gap-1 pt-1 pb-6 text-body leading-relaxed">
              <strong className="font-semibold text-foreground">{term}</strong>
              <span className="text-muted-foreground">{body}</span>
            </p>
          </li>
        ))}
      </ol>
    </div>
  )
}
