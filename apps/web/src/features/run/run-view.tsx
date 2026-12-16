import { useEffect, useId } from 'react'
import { algorithmKeys } from '@graphed/engine'
import { engineText } from '@/i18n'

import { useKeptState, useMediaQuery } from '@graphed/hooks'
import { DetailsButton, DetailsPanel, Inline } from '@graphed/ui'
import { SidePane } from '@/features/canvas'
import { PaneToggle } from '@/features/editor'
import { structureTexts } from '@/features/navigation'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch } from '@/store'
import { playbackListening, playbackPaused, playerOpened } from '@/store/player'
import { useActiveStructure, useAlgorithm, useRouteMeta } from '@/routing'

import { RunCanvas } from './run-canvas'
import { RunCommandBar } from './run-command-bar'
import { RunPane } from './run-pane'
import { RunTimeline } from './run-timeline'
import { usePlayerShortcuts } from './use-player-shortcuts'

// The Run route: the algorithm and its options, the canvas with the
// current step, the state pane and the timeline.
export function RunView() {
  const dispatch = useAppDispatch()
  const algorithm = useAlgorithm()
  const { id } = algorithm
  const structure: string = algorithm.structure.kind
  const name = engineText(algorithmKeys.name(algorithm))
  const texts = structureTexts(useActiveStructure())
  useRouteMeta({
    title: m.meta_run({ algorithm: name }),
    description: texts.runDescription({ algorithm: name }),
  })
  usePlayerShortcuts()
  // the details under the canvas (below a wide screen): open at a peek to
  // start with, and as they were left after a language switch
  const [details, setDetails] = useKeptState('run-details', true)
  const panel = useId()
  const narrow = !useMediaQuery('(min-width: 64rem)', true)
  // playback ticks only while Run is on screen
  useEffect(() => dispatch(playbackListening), [dispatch])
  // an algorithm opens on its first step (or where Run was left); leaving pauses playback, so
  // nothing ticks unseen
  useEffect(() => {
    dispatch(playerOpened({ algorithm: id, structure }))
    return () => void dispatch(playbackPaused())
  }, [dispatch, id, structure])
  return (
    <>
      {/* the view's heading, for the outline; the canvas shows what it is */}
      <h1 className="sr-only">{m.view_runHeading({ algorithm: name })}</h1>
      <RunCommandBar
        trailing={
          <>
            <PaneToggle from="lg" />
            <DetailsButton
              label={m.commands_details()}
              open={details}
              onOpenChange={setDetails}
              controls={panel}
              className="lg:hidden"
            />
          </>
        }
      />
      <Inline grow align="stretch" className="min-h-0">
        <section aria-label={m.canvas_region()} className="relative min-w-0 flex-1">
          <RunCanvas />
        </section>
        <SidePane from="lg">
          <RunPane />
        </SidePane>
      </Inline>
      {/* below a wide screen the details sit under the canvas, which keeps
          its width and stays in view above them; mounted only there, so the
          pane's content is in the page once */}
      {narrow && (
        <DetailsPanel
          id={panel}
          label={m.commands_details()}
          closeLabel={m.commands_detailsClose()}
          resizeLabel={m.commands_detailsResize()}
          open={details}
          onOpenChange={setDetails}
        >
          <RunPane />
        </DetailsPanel>
      )}
      <RunTimeline />
    </>
  )
}
