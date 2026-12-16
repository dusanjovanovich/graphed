import { Keyboard } from 'lucide-react'

import { Button, Kbd, PaneHeader, PaneSection, Stack } from '@graphed/ui'
import { shellDialogKeys, useShellDialogs } from '@/features/help'
import { hotkeyLabel } from '@/i18n'
import { m } from '@/paraglide/messages.js'

import type { BuildParts } from '../build-parts'

// The Build view's details pane: the structure as a whole, then whatever
// is selected, then the way to every key and gesture.
export function Inspector({ parts }: { parts: BuildParts }) {
  const dialogs = useShellDialogs()
  return (
    <Stack grow scroll>
      <PaneHeader title={parts.title()} />
      <PaneSection>
        <parts.Summary />
      </PaneSection>
      <PaneSection title={m.inspector_selection()}>
        <parts.Selection />
      </PaneSection>
      <PaneSection>
        <Button
          variant="ghost"
          size="sm"
          // the icon lines up with the pane's text, past the button's padding
          className="-ml-2.5 self-start text-muted-foreground"
          onClick={() => dialogs.open('shortcuts')}
          onPointerEnter={() => dialogs.warm('shortcuts')}
          onFocus={() => dialogs.warm('shortcuts')}
        >
          <Keyboard aria-hidden />
          {m.shortcuts_title()}
          {shellDialogKeys.shortcuts.map((key) => (
            <Kbd key={hotkeyLabel(key)}>{hotkeyLabel(key)}</Kbd>
          ))}
        </Button>
      </PaneSection>
    </Stack>
  )
}
