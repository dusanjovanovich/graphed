import { useEffect } from 'react'
import { useLocation, useNavigate, useRouteError } from 'react-router'

import { useCopy } from '@graphed/hooks'
import { Button, ErrorState } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { paths, useActiveStructure } from '@/routing'
import { useAppDispatch } from '@/store'
import { graphLoaded, starterGraph } from '@/store/document'

import { releaseFirstFrame } from './first-frame'

function describe(error: unknown) {
  if (error instanceof Error) return `${error.name}: ${error.message}\n${error.stack ?? ''}`.trim()
  return String(error)
}

// A view's code that didn't arrive (offline before it was cached, or old
// files gone after a deploy), as each browser words it.
const notLoaded = (error: unknown) =>
  error instanceof Error &&
  /dynamically imported module|importing a module script|error loading dynamically/i.test(
    error.message,
  )

// Shown in place of a view that crashed (or whose code failed to load, which
// it says in its own words), with the shell still around it. "Try again"
// renders or loads the view again; "Start over" also replaces the graph,
// for errors the graph itself causes.
export function RouteError() {
  const error = useRouteError()
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useAppDispatch()
  const structure = useActiveStructure()
  // a page that failed to load is still a page: the first frame goes
  useEffect(releaseFirstFrame, [])
  const details = describe(error)
  const retry = () => void navigate(location, { replace: true })
  const startOver = () => {
    dispatch(graphLoaded(starterGraph()))
    void navigate(paths.build(structure))
  }
  // without clipboard permission the details stay visible below
  const { copy, status } = useCopy()
  const offline = notLoaded(error)
  return (
    <ErrorState
      title={offline ? m.error_loadTitle() : m.error_title()}
      description={offline ? m.error_loadBody() : m.error_body()}
      details={details}
      detailsLabel={m.error_details()}
      actions={
        <>
          <Button size="sm" onClick={retry}>
            {m.error_retry()}
          </Button>
          {!offline && (
            <Button size="sm" variant="outline" onClick={startOver}>
              {m.error_startOver()}
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => void copy(details)}>
            {status === 'copied' ? m.error_copied() : m.error_copy()}
          </Button>
        </>
      }
    />
  )
}
