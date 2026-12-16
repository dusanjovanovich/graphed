import { Button, Kbd } from '@graphed/ui'
import { hotkeyLabel } from '@/i18n'
import { m } from '@/paraglide/messages.js'

import { commands } from '../../commands'
import { useRunCommand } from '../../use-commands'

const [shortcut] = commands.delete.shortcuts

export function DeleteSelectedButton() {
  const run = useRunCommand()
  return (
    <Button variant="outline" size="sm" className="self-start" onClick={() => run(commands.delete)}>
      {m.inspector_deleteSelected()}
      {shortcut && <Kbd>{hotkeyLabel(shortcut)}</Kbd>}
    </Button>
  )
}
