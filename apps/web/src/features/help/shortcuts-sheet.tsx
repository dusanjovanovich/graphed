import type { ReactNode } from 'react'

import type { Hotkey } from '@graphed/hooks'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  cn,
  Heading,
  Kbd,
  Text,
  Toggle,
} from '@graphed/ui'
import { commandsFor, gestures, selectEnabledCommandIds } from '@/features/editor'
import { useActiveStructure } from '@/routing'
import { hotkeyLabel, useLocale } from '@/i18n'
import { m } from '@/paraglide/messages.js'
import { shallowEqual } from 'react-redux'
import { useAppDispatch, useAppSelector } from '@/store'
import { selectSingleKeys, singleKeysToggled } from '@/store/preferences'
import { selectIsWeighted } from '@/store/document'
import { playerKeys } from '@/lib/player-keys'

import { shellDialogKeys } from './shell-dialogs-context'

interface Row {
  label: string
  keys: ReactNode
}

// "add a node" → "Add a node": the gesture list's phrases start a row here
const sentence = (text: string, locale: string) =>
  text.charAt(0).toLocaleUpperCase(locale) + text.slice(1)

const keysOf = (hotkeys: readonly Hotkey[]) =>
  hotkeys.map((hotkey) => <Kbd key={hotkeyLabel(hotkey)}>{hotkeyLabel(hotkey)}</Kbd>)

// "Previous step, Next step", the way the language lists things
const both = (a: string, b: string, locale: string) =>
  new Intl.ListFormat(locale, { style: 'short', type: 'unit' }).format([a, b])

// the shell's own keys, and the player's: the same tables they're bound from
const anywhere = (): Row[] => [
  { label: m.palette_open(), keys: keysOf(shellDialogKeys.palette) },
  { label: m.shortcuts_sheet(), keys: keysOf(shellDialogKeys.shortcuts) },
]
const player = (locale: string): Row[] => [
  { label: m.shortcuts_playPause(), keys: keysOf(playerKeys.playPause) },
  {
    label: both(m.timeline_previous(), m.timeline_next(), locale),
    keys: keysOf([...playerKeys.previous, ...playerKeys.next]),
  },
  {
    label: both(m.timeline_first(), m.timeline_last(), locale),
    keys: keysOf([...playerKeys.first, ...playerKeys.last]),
  },
  { label: m.shortcuts_speed(), keys: keysOf([...playerKeys.slower, ...playerKeys.faster]) },
  { label: m.timeline_detailed(), keys: keysOf(playerKeys.detailed) },
]

// `even`: two equal columns, for rows whose right side is words (the
// gestures), so neither side squeezes the other into a narrow wrap
function Group({
  title,
  rows,
  even = false,
}: {
  title: string
  rows: readonly Row[]
  even?: boolean | undefined
}) {
  return (
    <section className="flex flex-col gap-stack">
      <Heading level={3} eyebrow>
        {title}
      </Heading>
      <dl
        className={cn(
          'grid gap-x-gutter gap-y-1.5 text-body',
          // design-allow: names take the room, keys their own width
          even ? 'grid-cols-2' : 'grid-cols-[1fr_auto]',
        )}
      >
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="flex justify-end gap-cluster text-right">{row.keys}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

// The switch for keys that are one character alone (N, E, ? and the like):
// speech input types such characters, and a spoken word shouldn't delete a
// node. Off, the keys with ⌘, the arrows and the named keys still work.
function SingleKeys() {
  const dispatch = useAppDispatch()
  const on = useAppSelector(selectSingleKeys)
  return (
    <div className="flex items-center justify-between gap-cluster border-y py-2">
      <Text size="caption" tone="muted">
        {m.shortcuts_singleKeysHint()}
      </Text>
      <Toggle
        size="sm"
        variant="outline"
        pressed={on}
        onPressedChange={() => dispatch(singleKeysToggled())}
      >
        {m.shortcuts_singleKeys()}
      </Toggle>
    </div>
  )
}

// Every key and gesture, by where it works. Built from the command
// registry, so a new command's key shows up here by itself.
export function ShortcutsSheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  // subscribed, not read once: the compiler may cache a render-time read
  const structure = useActiveStructure()
  const inRun = useAppSelector(
    (state) => selectEnabledCommandIds(state, { view: 'run', structure }),
    shallowEqual,
  )
  const weighted = useAppSelector(selectIsWeighted)
  const locale = useLocale()
  // the keys of the structure on screen (another's may mean something else)
  const withKeys = commandsFor(structure).filter(
    (command) =>
      command.shortcuts?.length &&
      (command.structure === undefined || command.structure === structure),
  )
  const gestureRows = gestures(structure, weighted).map(({ term, value }) => ({
    label: sentence(value, locale),
    keys: <span className="text-label">{term}</span>,
  }))
  const row = (command: (typeof withKeys)[number]): Row => ({
    label: command.label(),
    keys: keysOf(command.shortcuts ?? []),
  })
  // a command that also works in Run belongs to the canvas, not to Build
  const canvas = withKeys.filter((command) => inRun.includes(command.id))
  const build = withKeys.filter((command) => !canvas.includes(command))
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={m.shortcuts_close()} className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-heading">{m.shortcuts_title()}</DialogTitle>
          <DialogDescription>{m.shortcuts_description()}</DialogDescription>
        </DialogHeader>
        <SingleKeys />
        <div className="grid gap-section md:grid-cols-2">
          <div className="flex flex-col gap-section">
            <Group title={m.shortcuts_groupApp()} rows={anywhere()} />
            <Group title={m.rail_build()} rows={build.map(row)} />
          </div>
          <div className="flex flex-col gap-section">
            <Group title={m.canvas_region()} rows={canvas.map(row)} />
            <Group title={m.rail_run()} rows={player(locale)} />
            {gestureRows.length > 0 && (
              <Group title={m.shortcuts_groupGestures()} even rows={gestureRows} />
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
