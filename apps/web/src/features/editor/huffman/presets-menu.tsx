import { Shapes } from 'lucide-react'

import { huffmanPresets } from '@graphed/engine'
import {
  CommandButton,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  MenuButton,
} from '@graphed/ui'
import { engineText } from '@/i18n'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch } from '@/store'
import { huffmanLoaded } from '@/store/huffman'

const large = huffmanPresets.filter((preset) => !preset.small)
const small = huffmanPresets.filter((preset) => preset.small)

type Preset = (typeof huffmanPresets)[number]

// Each preset as its text, under its name: a text has no tree to picture
// until Run builds one.
function PresetList({ presets }: { presets: readonly Preset[] }) {
  const dispatch = useAppDispatch()
  return presets.map((preset) => (
    <DropdownMenuItem
      key={preset.id}
      className="flex-col items-stretch gap-1"
      onSelect={() => dispatch(huffmanLoaded(preset.build()))}
    >
      <span className="text-label">{engineText(preset.label)}</span>
      <span className="truncate font-mono text-caption text-muted-foreground">
        {preset.build().text}
      </span>
    </DropdownMenuItem>
  ))
}

// Loads one of the engine's preset texts: the full-size ones, then small
// ones for stepping through by hand.
export function HuffmanPresetsMenu() {
  return (
    <MenuButton
      width="xl"
      trigger={<CommandButton icon={Shapes} label={m.commands_presets()} showLabel menu />}
    >
      <PresetList presets={large} />
      <DropdownMenuSeparator />
      <DropdownMenuLabel>{m.commands_presetsSmall()}</DropdownMenuLabel>
      <PresetList presets={small} />
    </MenuButton>
  )
}
