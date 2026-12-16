import { createGraphView } from '@graphed/engine'
import { GraphThumbnail } from '@graphed/viz'
import { layoutOrder } from '@/features/canvas'
import { useAppSelector } from '@/store'
import { selectGraph } from '@/store/document'

// the graph you have, as a picture
export function GraphPicture() {
  const graph = useAppSelector(selectGraph)
  return <GraphThumbnail graph={layoutOrder(createGraphView(graph))} className="size-full" />
}
