import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@graphed/ui'
import { useCanvas } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import { graphLoaded } from '@/store/document'
import { importClosed, selectIsImporting } from '@/store/editor'

import { ImportForm } from './import-form'
import type { Draft } from './use-import-draft'

// Imports a graph from text or a file, replacing the current one (undoably).
// Opened by the import command (I).
export function ImportDialog() {
  const dispatch = useAppDispatch()
  const canvas = useCanvas()
  const open = useAppSelector(selectIsImporting)
  const load = ({ graph, positions }: Draft & { kind: 'graph' }) => {
    if (positions) canvas.placeGraph(positions)
    dispatch(graphLoaded(graph))
    dispatch(importClosed())
  }
  return (
    <Dialog open={open} onOpenChange={(next) => !next && dispatch(importClosed())}>
      <DialogContent closeLabel={m.import_cancel()} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{m.import_title()}</DialogTitle>
          <DialogDescription>{m.import_description()}</DialogDescription>
        </DialogHeader>
        <ImportForm onImport={load} />
      </DialogContent>
    </Dialog>
  )
}
