import { Stack, Text } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'

import { DeleteSelectedButton } from './delete-selected-button'

export function ManyDetails({ count }: { count: number }) {
  return (
    <Stack gap="3">
      <Text as="p">{m.inspector_many({ count })}</Text>
      <DeleteSelectedButton />
    </Stack>
  )
}
