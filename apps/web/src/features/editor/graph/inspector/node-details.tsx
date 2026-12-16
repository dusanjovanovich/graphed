import type { NodeId } from '@graphed/engine'
import { neighbourLabels } from '@graphed/engine'
import { Field, Input, Stack } from '@graphed/ui'
import { useCommitKeys } from '@graphed/hooks'
import { useAppSelector } from '@/store'
import { selectGraphView } from '@/store/document'
import { m } from '@/paraglide/messages.js'

import { listOrNone } from '@/i18n/lists'

import { useLabelDraft } from '../use-label-draft'
import { PinStatus } from './pin-status'

export function NodeDetails({ id }: { id: NodeId }) {
  const view = useAppSelector(selectGraphView)
  const draft = useLabelDraft(id)
  const onKeyDown = useCommitKeys({ onCommit: draft.commit, onCancel: draft.reset })

  return (
    <Stack gap="3">
      <Field label={m.inspector_label()} error={draft.error}>
        {(control) => (
          <Input
            {...control}
            value={draft.value}
            onChange={(e) => draft.setValue(e.target.value)}
            onBlur={draft.commit}
            onKeyDown={onKeyDown}
          />
        )}
      </Field>
      <PinStatus id={id} neighbours={listOrNone(neighbourLabels(view, id))} />
    </Stack>
  )
}
