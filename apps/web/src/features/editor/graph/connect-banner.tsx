import { Button, CommandGroup, Text } from '@graphed/ui'
import { useAppDispatch, useAppSelector } from '@/store'
import { connectModeExited, selectConnectSourceLabel, selectIsConnecting } from '@/store/editor'
import { m } from '@/paraglide/messages.js'

// While connecting: what to click next, and a way out.
export function ConnectBanner() {
  const dispatch = useAppDispatch()
  const connecting = useAppSelector(selectIsConnecting)
  const source = useAppSelector(selectConnectSourceLabel)
  if (!connecting) return null
  return (
    <CommandGroup className="ml-2 gap-2 bg-selected py-1 pr-1 pl-3 text-selected-foreground">
      <Text as="output" size="caption" weight="medium" nowrap>
        {source ? m.connect_pickTarget({ label: source }) : m.connect_pickSource()}
      </Text>
      <Button size="xs" variant="outline" onClick={() => dispatch(connectModeExited())}>
        {m.connect_exit()}
      </Button>
    </CommandGroup>
  )
}
