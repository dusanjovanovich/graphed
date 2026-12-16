import { FolderOpen } from 'lucide-react'

import { IMPORT_LIMITS } from '@graphed/engine'
import { requestOpenFile } from '@/features/share'
import { m } from '@/paraglide/messages.js'

import { building, type Command } from './types'

// Asks for a Graphed JSON file and hands its text on. A file over the size
// limit is handed on as text over it, so it gets the same notice as a
// large link without being read.
function pickFile() {
  // oxlint-disable-next-line react/forbid-elements -- a picker opened by the command, never rendered
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'application/json,.json'
  input.addEventListener('change', () => {
    const picked = input.files?.[0]
    if (!picked) return
    if (picked.size > IMPORT_LIMITS.chars) requestOpenFile(' '.repeat(IMPORT_LIMITS.chars + 1))
    else void picked.text().then(requestOpenFile)
  })
  input.click()
}

// Commands that bring in a document from the device.
export const fileCommands = {
  openFile: {
    id: 'open-file',
    label: m.commands_openFile,
    icon: FolderOpen,
    shortcuts: [{ key: 'o', mod: true }],
    isEnabled: building,
    run: pickFile,
  },
} satisfies Record<string, Command>
