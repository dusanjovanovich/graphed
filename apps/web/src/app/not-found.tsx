import { Link } from 'react-router'
import { MapPinOff } from 'lucide-react'

import { Button, EmptyState, Inline } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { paths, useActiveStructure, useRouteMeta } from '@/routing'

export function NotFound() {
  // an unknown address answers like any other (a single-page app); this
  // keeps it out of search results
  useRouteMeta({ title: m.meta_notFound(), robots: 'noindex' })
  const structure = useActiveStructure()
  return (
    <EmptyState
      icon={<MapPinOff aria-hidden />}
      title={m.notFound_title()}
      level={2}
      // centered in the space the view would take
      className="m-auto items-center p-6 text-center"
      action={
        <Inline gap="2" justify="center" wrap>
          <Button asChild size="sm">
            <Link to={paths.build(structure)}>{m.notFound_back()}</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to={paths.learn(structure)}>{m.notFound_learn()}</Link>
          </Button>
          <Button asChild size="sm" variant="ghost">
            <Link to={paths.home()}>{m.notFound_home()}</Link>
          </Button>
        </Inline>
      }
    >
      {m.notFound_body()}
    </EmptyState>
  )
}
