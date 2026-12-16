import type { NodeId } from '@graphed/engine'
import { Button, PropertyList } from '@graphed/ui'
import { useCanvas, useNodePinned } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'

// A node's neighbours and whether it is pinned, with a way to release it.
export function PinStatus({ id, neighbours }: { id: NodeId; neighbours: string }) {
  const { layout } = useCanvas()
  const pinned = useNodePinned(id)
  return (
    <>
      <PropertyList
        items={[
          { term: m.inspector_neighbours(), value: neighbours },
          {
            term: m.inspector_position(),
            value: pinned ? m.inspector_pinned() : m.inspector_free(),
          },
        ]}
      />
      {pinned && (
        <Button variant="outline" size="sm" className="self-start" onClick={() => layout.unpin(id)}>
          {m.inspector_unpin()}
        </Button>
      )}
    </>
  )
}
