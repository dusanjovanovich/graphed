import { edgeKinds, type EdgeId } from '@graphed/engine'
import { useCommitKeys } from '@graphed/hooks'
import { Field, Input, PropertyList, Stack, Text } from '@graphed/ui'
import { useAppSelector } from '@/store'
import { selectGraph, selectGraphView } from '@/store/document'
import { m } from '@/paraglide/messages.js'

import { useWeightDraft } from '../use-weight-draft'
import { DeleteSelectedButton } from './delete-selected-button'

function WeightInput({ id }: { id: EdgeId }) {
  const draft = useWeightDraft(id)
  const onKeyDown = useCommitKeys({ onCommit: draft.commit, onCancel: draft.reset })
  return (
    <Field label={m.inspector_weight()} error={draft.error}>
      {(control) => (
        <Input
          {...control}
          inputMode="decimal"
          className="font-mono"
          value={draft.value}
          onChange={(e) => draft.setValue(e.target.value)}
          onBlur={draft.commit}
          onKeyDown={onKeyDown}
        />
      )}
    </Field>
  )
}

export function EdgeDetails({ id }: { id: EdgeId }) {
  const graph = useAppSelector(selectGraph)
  const view = useAppSelector(selectGraphView)
  const edge = view.edge(id)
  if (!edge) return null
  const { selfLoop, parallel } = edgeKinds(graph, edge)
  const kinds = [
    ...(selfLoop ? [m.inspector_selfLoop()] : []),
    ...(parallel ? [m.inspector_parallel({ count: parallel })] : []),
  ]

  return (
    <Stack gap="3">
      <Text as="p" size="subtitle" weight="semibold">
        {`${view.label(edge.source)} ${graph.directed ? '→' : '–'} ${view.label(edge.target)}`}
      </Text>
      {/* remount when the weight changes elsewhere (e.g. edited on the canvas) */}
      {graph.weighted && <WeightInput key={`${id}:${edge.weight}`} id={id} />}
      <PropertyList
        items={[
          { term: m.inspector_edge(), value: <Text mono>{id}</Text> },
          ...(kinds.length > 0 ? [{ term: m.inspector_kind(), value: kinds.join(', ') }] : []),
        ]}
      />
      <DeleteSelectedButton />
    </Stack>
  )
}
