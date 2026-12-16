import type { ComponentType } from 'react'

import { GraphThumbnail, type VizGraphData } from '@graphed/viz'
import { useAppSelector, type RootState } from '@/store'

// A tree-shaped structure's picture beside a note: the one you have, drawn
// small, top-down. Each structure gives its view and how it's drawn.
export function treePicture<V>(
  selectView: (state: RootState) => V,
  toViz: (view: V) => VizGraphData,
): ComponentType {
  return function TreePicture() {
    const view = useAppSelector(selectView)
    return <GraphThumbnail graph={toViz(view)} layout="tree" className="size-full" />
  }
}
