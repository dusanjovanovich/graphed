import type { ReactNode } from 'react'

import { CommandBar, CommandGroup, CommandSeparator } from '@graphed/ui'

import { ViewCommands } from '@/features/editor'
import { m } from '@/paraglide/messages.js'
import { useAlgorithm } from '@/routing'

import { AlgorithmPicker } from './algorithm-picker'
import { OptionsForm } from './options-form'

// The algorithm and its options, then the canvas's view (zoom, fit), as in
// Build.
export function RunCommandBar({ trailing }: { trailing?: ReactNode | undefined }) {
  const algorithm = useAlgorithm()
  const hasOptions = Object.keys(algorithm.options).length > 0
  return (
    <CommandBar label={m.commands_label()} end={trailing}>
      <CommandGroup>
        <AlgorithmPicker />
      </CommandGroup>
      {hasOptions && (
        <>
          <CommandSeparator />
          <CommandGroup>
            <OptionsForm algorithm={algorithm} />
          </CommandGroup>
        </>
      )}
      <CommandSeparator />
      <CommandGroup>
        <ViewCommands />
      </CommandGroup>
    </CommandBar>
  )
}
