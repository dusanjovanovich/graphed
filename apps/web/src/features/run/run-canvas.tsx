import { useRef, useState } from 'react'

import { useResizeObserver } from '@graphed/hooks'
import { useActiveStructure } from '@/routing'

import { NarrationBar } from './narration-bar'
import { RunProblem } from './run-problem'
import { runParts } from './structures'
import { usePlayer } from './use-player'

// The structure as the player shows it (its own canvas), with the step's
// message on top, or why the algorithm can't run.
export function RunCanvas() {
  const { Canvas } = runParts(useActiveStructure())
  const { run } = usePlayer()
  // what covers the canvas's top (the narration bar, or the card that says
  // why the algorithm can't run), measured, so the structure fits below it
  const cover = useRef<HTMLDivElement>(null)
  const [covered, setCovered] = useState(0)
  useResizeObserver(cover, (entry) => setCovered(Math.round(entry.contentRect.height)))
  return (
    <Canvas fitTop={covered}>
      <div ref={cover} className="pointer-events-none absolute inset-x-0 top-0">
        {run?.ok === false ? <RunProblem run={run} /> : <NarrationBar />}
      </div>
    </Canvas>
  )
}
