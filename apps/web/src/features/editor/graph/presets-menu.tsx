import { Shapes } from 'lucide-react'

import {
  CommandButton,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  MenuButton,
} from '@graphed/ui'
import { createGraphView, graphPresets } from '@graphed/engine'
import { GraphThumbnail } from '@graphed/viz'
import { layoutOrder } from '@/features/canvas'
import { useAppDispatch } from '@/store'
import { engineText } from '@/i18n'
import { graphLoaded } from '@/store/document'
import { m } from '@/paraglide/messages.js'

const large = graphPresets.filter((preset) => !preset.small)
const small = graphPresets.filter((preset) => preset.small)

type Preset = (typeof graphPresets)[number]

// Each preset as a picture of its shape with its name, two to a row.
function PresetGrid({ presets }: { presets: readonly Preset[] }) {
  const dispatch = useAppDispatch()
  return (
    <div className="grid grid-cols-2 gap-cluster">
      {presets.map((preset) => (
        <DropdownMenuItem
          key={preset.id}
          className="flex-col items-stretch gap-1 p-1.5"
          onSelect={() => dispatch(graphLoaded(preset.build()))}
        >
          <span className="flex h-16 items-center justify-center border border-border-subtle bg-canvas p-1.5">
            <GraphThumbnail
              graph={layoutOrder(createGraphView(preset.build()))}
              className="size-full"
            />
          </span>
          <span className="truncate text-label">{engineText(preset.label)}</span>
        </DropdownMenuItem>
      ))}
    </div>
  )
}

// Loads one of the engine's preset graphs: the full-size ones, then small
// versions for stepping through by hand.
export function PresetsMenu() {
  return (
    <MenuButton
      width="xl"
      trigger={<CommandButton icon={Shapes} label={m.commands_presets()} showLabel menu />}
    >
      <PresetGrid presets={large} />
      <DropdownMenuSeparator />
      <DropdownMenuLabel>{m.commands_presetsSmall()}</DropdownMenuLabel>
      <PresetGrid presets={small} />
    </MenuButton>
  )
}
