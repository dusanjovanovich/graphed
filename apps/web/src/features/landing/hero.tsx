import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'

import { Accent, Button, DisplayHeading, Lead } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { defaultStructure, paths } from '@/routing'

export function OpenApp() {
  return (
    <Button asChild size="lg" className="self-start">
      <Link to={paths.build(defaultStructure)}>
        {m.landing_openApp()}
        <ArrowRight aria-hidden />
      </Link>
    </Button>
  )
}

// The page's headline, what it is in a sentence, and the way into the app:
// the first node's words, beside the small world on wide screens and at
// the top of the spine otherwise. `after` follows the button (the opening's
// hint to scroll).
export function Hero({ size, after }: { size: string; after?: ReactNode | undefined }) {
  return (
    <div className="flex flex-col gap-7">
      <DisplayHeading level={1} size={1} id="you-title" style={{ fontSize: size }}>
        {m.landing_heroLine1()} <Accent tone="flame">{m.landing_heroLine2()}</Accent>
      </DisplayHeading>
      <Lead>{m.landing_heroLead()}</Lead>
      <OpenApp />
      {after}
    </div>
  )
}
