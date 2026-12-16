import type { UnknownAction } from '@reduxjs/toolkit'
import { Shapes } from 'lucide-react'
import type { ComponentProps } from 'react'

import {
  CommandButton,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  MenuButton,
} from '@graphed/ui'
import { GraphThumbnail, type VizGraphData } from '@graphed/viz'
import { engineText } from '@/i18n'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch } from '@/store'

interface PresetLike<S> {
  readonly id: string
  readonly label: string
  readonly small?: boolean | undefined
  build(): S
}

interface PresetsMenuProps<S> {
  presets: readonly PresetLike<S>[]
  load: (structure: S) => UnknownAction
  // The still picture of one preset's structure, and its layout (tidy for trees).
  toViz: (structure: S) => VizGraphData
  layout?: ComponentProps<typeof GraphThumbnail>['layout']
}

// Each preset as a picture with its name, two to a row.
function PresetGrid<S>({ presets, load, toViz, layout }: PresetsMenuProps<S>) {
  const dispatch = useAppDispatch()
  return (
    <div className="grid grid-cols-2 gap-cluster">
      {presets.map((preset) => {
        const structure = preset.build()
        return (
          <DropdownMenuItem
            key={preset.id}
            className="flex-col items-stretch gap-1 p-1.5"
            onSelect={() => dispatch(load(preset.build()))}
          >
            <span className="flex h-16 items-center justify-center border border-border-subtle bg-canvas p-1.5">
              <GraphThumbnail graph={toViz(structure)} layout={layout} className="size-full" />
            </span>
            <span className="truncate text-label">{engineText(preset.label)}</span>
          </DropdownMenuItem>
        )
      })}
    </div>
  )
}

// Loads one of a structure's engine presets: the full-size ones, then the
// small ones for stepping through by hand.
export function PresetsMenu<S>({ presets, load, toViz, layout }: PresetsMenuProps<S>) {
  return (
    <MenuButton
      width="xl"
      trigger={<CommandButton icon={Shapes} label={m.commands_presets()} showLabel menu />}
    >
      <PresetGrid
        presets={presets.filter((p) => !p.small)}
        load={load}
        toViz={toViz}
        layout={layout}
      />
      <DropdownMenuSeparator />
      <DropdownMenuLabel>{m.commands_presetsSmall()}</DropdownMenuLabel>
      <PresetGrid
        presets={presets.filter((p) => p.small)}
        load={load}
        toViz={toViz}
        layout={layout}
      />
    </MenuButton>
  )
}
