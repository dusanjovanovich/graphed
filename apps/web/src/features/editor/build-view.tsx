import { useEffect, useState } from 'react'

import { useMediaQuery } from '@graphed/hooks'
import { DetailsSheet, Inline } from '@graphed/ui'
import { SidePane } from '@/features/canvas'
import { structureTexts } from '@/features/navigation'
import { m } from '@/paraglide/messages.js'
import { useActiveStructure, useRouteMeta } from '@/routing'
import { useAppDispatch, useAppSelector } from '@/store'
import {
  connectModeExited,
  editorOpened,
  importClosed,
  keyEditEnded,
  selectKeyEditing,
  weightEditEnded,
} from '@/store/editor'

import { PaneToggle } from './command-bar/command-items'
import { EditorCommandBar } from './command-bar/editor-command-bar'
import { Inspector } from './inspector/inspector'
import type { BuildParts } from './build-parts'
import { useBuildParts } from './structures'

// The inspector as a sheet, on phones. It opens itself when a command asks
// for a key to type into it (a heap's Add key, a B-tree's Insert key),
// since its field is otherwise off screen, and closes once that key is
// typed or left.
function DetailsOnPhone({ parts }: { parts: BuildParts }) {
  const dispatch = useAppDispatch()
  const phone = !useMediaQuery('(min-width: 48rem)', true)
  const entering = useAppSelector(selectKeyEditing) !== null && parts.keysInInspector === true
  const [open, setOpen] = useState(false)
  // whether it opened for the key, not by its button
  const [forKey, setForKey] = useState(false)
  if (phone && entering && !open) {
    setOpen(true)
    setForKey(true)
  } else if (forKey && !entering) {
    setOpen(false)
    setForKey(false)
  }
  return (
    <DetailsSheet
      label={m.commands_details()}
      closeLabel={m.commands_detailsClose()}
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        setForKey(false)
        // closed by hand: the key isn't asked for any more
        if (!next && entering) dispatch(keyEditEnded())
      }}
    >
      <Inspector parts={parts} />
    </DetailsSheet>
  )
}

// The Build route: command bar, the editable canvas and the inspector (a
// sheet on phones), with the structure's own parts in each.
export function BuildView() {
  const dispatch = useAppDispatch()
  const structure = useActiveStructure()
  // the editor's session is for the structure on screen
  useEffect(() => void dispatch(editorOpened(structure)), [dispatch, structure])
  const texts = structureTexts(structure)
  const parts = useBuildParts(structure)
  useRouteMeta({ title: texts.buildTitle(), description: texts.buildDescription() })
  // leaving Build ends connect mode, weight editing and importing, so
  // none is waiting on return
  useEffect(
    () => () => {
      dispatch(connectModeExited())
      dispatch(weightEditEnded())
      dispatch(importClosed())
    },
    [dispatch],
  )
  return (
    <>
      {/* the view's heading, for the outline; the canvas shows what it is */}
      <h1 className="sr-only">{texts.buildHeading()}</h1>
      <EditorCommandBar
        parts={parts}
        trailing={
          <>
            <PaneToggle />
            <DetailsOnPhone parts={parts} />
          </>
        }
      />
      <Inline grow align="stretch">
        <section aria-label={m.canvas_region()} className="relative min-w-0 flex-1">
          <parts.Canvas />
        </section>
        <SidePane>
          <Inspector parts={parts} />
        </SidePane>
      </Inline>
      <parts.Dialogs />
    </>
  )
}
