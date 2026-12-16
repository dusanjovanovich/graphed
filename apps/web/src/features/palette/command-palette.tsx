import { Palette, PaletteDialog, PaletteEmpty, PaletteInput, PaletteList } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'

import {
  AlgorithmItems,
  CommandItems,
  PresetItems,
  SettingItems,
  ViewItems,
} from './palette-groups'
import { StructureItems } from './structure-items'

// One search box for everything: the editor's commands (with their keys),
// the views, every algorithm to run or read about, the presets, the theme
// and the language. Choosing an item runs it and closes the palette.
export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const done = () => onOpenChange(false)
  return (
    <PaletteDialog
      open={open}
      onOpenChange={onOpenChange}
      title={m.palette_title()}
      description={m.palette_description()}
    >
      <Palette loop>
        <PaletteInput placeholder={m.palette_placeholder()} />
        <PaletteEmpty>{m.palette_empty()}</PaletteEmpty>
        <PaletteList>
          <CommandItems done={done} />
          <ViewItems done={done} />
          <StructureItems done={done} />
          <AlgorithmItems done={done} />
          <PresetItems done={done} />
          <SettingItems done={done} />
        </PaletteList>
      </Palette>
    </PaletteDialog>
  )
}
