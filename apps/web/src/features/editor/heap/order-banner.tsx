import { Button, CommandGroup, Text } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppSelector } from '@/store'
import { selectHeapView } from '@/store/heap'

import { heapCommands as commands } from './commands'
import { useRunCommand } from '../use-commands'

// While the array breaks the heap order: how many parents come after a
// child, and Heapify to put it back.
export function HeapOrderBanner() {
  const view = useAppSelector(selectHeapView)
  const run = useRunCommand()
  const count = view.violations().length
  if (count === 0) return null
  return (
    <CommandGroup className="ml-2 gap-2 bg-selected py-1 pr-1 pl-3 text-selected-foreground">
      <Text as="output" size="caption" weight="medium" nowrap>
        {m.heapBanner_outOfOrder({ count })}
      </Text>
      <Button size="xs" variant="outline" onClick={() => run(commands.heapifyNow)}>
        {m.heapCommands_heapify()}
      </Button>
    </CommandGroup>
  )
}
