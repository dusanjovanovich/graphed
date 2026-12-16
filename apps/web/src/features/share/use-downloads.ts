import { useParams } from 'react-router'

import { useCanvas, type CanvasController } from '@graphed/viz'
import { downloadText, fileName } from '@/lib/download'
import { useAppStore, type AppStore } from '@/store'
import { selectionCleared, selectionSet, selectSelection } from '@/store/editor'
import { BRAND } from '@/lib/project'

import { loadExport, loadLink } from './load'
import { useShareContext } from './use-share-link'

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))

// the picture without the selection outline, which is the editor's, not
// the graph's; the selection comes back right after, even if the export
// didn't load
async function pictureOf(store: AppStore, canvas: CanvasController) {
  const selection = selectSelection(store.getState())
  if (selection.length > 0) store.dispatch(selectionCleared())
  try {
    const [{ exportSvg }] = await Promise.all([loadExport(), nextFrame()])
    const shown = canvas.picture()
    return shown && exportSvg(shown.svg, { bounds: shown.bounds, title: BRAND })
  } finally {
    if (selection.length > 0) store.dispatch(selectionSet([...selection]))
  }
}

// The Share menu's downloads: the graph as a Graphed JSON file (with its
// layout and, in Run, the step), and the canvas as a standalone SVG.
export function useDownloads() {
  const store = useAppStore()
  const canvas = useCanvas()
  const context = useShareContext()
  const { algorithm } = useParams()

  const json = async () => {
    const { fileFor } = await loadLink()
    downloadText(`${fileName()}.json`, 'application/json', fileFor(store.getState(), context()))
  }

  const svg = async () => {
    const run = context().algorithm
    const text = await pictureOf(store, canvas)
    if (!text) return
    const step = run ? (await loadLink()).visibleStep(store.getState(), run) : 0
    const name = run && algorithm ? fileName(algorithm, 'step', step) : fileName()
    downloadText(`${name}.svg`, 'image/svg+xml', text)
  }

  return { json, svg }
}
