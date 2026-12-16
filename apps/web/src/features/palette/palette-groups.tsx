import { useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router'
import {
  BookOpen,
  Download,
  Keyboard,
  Languages,
  Monitor,
  Moon,
  Play,
  Shapes,
  Sun,
} from 'lucide-react'

import { algorithmKeys, structures } from '@graphed/engine'
import { algorithmsFor } from '@/lib/algorithms'
import { Kbd, PaletteGroup, PaletteItem, PaletteShortcut, useTheme } from '@graphed/ui'
import { shellDialogKeys, useShellDialogs } from '@/features/help'
import { viewItems } from '@/features/navigation'
import { commandsFor, selectEnabledCommandIds, useRunCommand, useWhere } from '@/features/editor'
import { shallowEqual } from 'react-redux'
import { changeLocale, engineText, hotkeyLabel, localeNames, locales, useLocale } from '@/i18n'
import { m } from '@/paraglide/messages.js'
import { canInstall, install, subscribeInstall } from '@/pwa'
import { paths, useActiveStructure, useMatchedAlgorithm } from '@/routing'
import { useAppDispatch, useAppSelector } from '@/store'
import { loadPreset } from '@/store/presets'

interface GroupProps {
  // closes the palette once an item ran
  done: () => void
}

// the editor's commands that can run right now, with their first key
export function CommandItems({ done }: GroupProps) {
  const where = useWhere()
  const run = useRunCommand()
  // subscribed, so the list follows the selection and the history while open
  const enabledIds = useAppSelector((state) => selectEnabledCommandIds(state, where), shallowEqual)
  const enabled = commandsFor(where.structure).filter((command) => enabledIds.includes(command.id))
  return (
    <PaletteGroup heading={m.palette_groupCommands()}>
      {enabled.map((command) => (
        <PaletteItem
          key={command.id}
          value={command.id}
          keywords={[command.label()]}
          onSelect={() => {
            done()
            run(command)
          }}
        >
          <command.icon aria-hidden />
          {command.label()}
          {command.shortcuts?.[0] && (
            <PaletteShortcut>
              <Kbd>{hotkeyLabel(command.shortcuts[0])}</Kbd>
            </PaletteShortcut>
          )}
        </PaletteItem>
      ))}
    </PaletteGroup>
  )
}

export function ViewItems({ done }: GroupProps) {
  const navigate = useNavigate()
  // Run and Learn keep the algorithm in view
  const algorithm = useMatchedAlgorithm()
  const views = viewItems(useActiveStructure(), algorithm)
  return (
    <PaletteGroup heading={m.palette_groupViews()}>
      {views.map((view) => (
        <PaletteItem
          key={view.to}
          value={`view ${view.to}`}
          keywords={[view.label]}
          onSelect={() => {
            done()
            void navigate(view.to)
          }}
        >
          <view.icon aria-hidden />
          {view.label}
        </PaletteItem>
      ))}
    </PaletteGroup>
  )
}

// every algorithm twice: to run it, and to read its note
export function AlgorithmItems({ done }: GroupProps) {
  const navigate = useNavigate()
  const kind = useActiveStructure()
  const algorithms = algorithmsFor(kind)
  const go = (to: string) => {
    done()
    void navigate(to)
  }
  const groups = [
    { heading: m.palette_groupRun(), icon: Play, to: (id: string) => paths.run(kind, id) },
    { heading: m.palette_groupLearn(), icon: BookOpen, to: (id: string) => paths.learn(kind, id) },
  ]
  return groups.map((group) => (
    <PaletteGroup key={group.heading} heading={group.heading}>
      {algorithms.map((algorithm) => {
        const name = engineText(algorithmKeys.name(algorithm))
        return (
          <PaletteItem
            key={algorithm.id}
            value={`${group.heading} ${algorithm.id}`}
            keywords={[name, engineText(algorithmKeys.short(algorithm))]}
            onSelect={() => go(group.to(algorithm.id))}
          >
            <group.icon aria-hidden />
            {name}
          </PaletteItem>
        )
      })}
    </PaletteGroup>
  ))
}

export function PresetItems({ done }: GroupProps) {
  const dispatch = useAppDispatch()
  // the presets of the structure on screen
  const kind = useActiveStructure()
  const presets: readonly { id: string; label: string; small?: boolean | undefined }[] =
    structures.get(kind)?.presets ?? []
  return (
    <PaletteGroup heading={m.palette_groupPresets()}>
      {presets.map((preset) => {
        const label = engineText(preset.label)
        const name = preset.small ? m.palette_presetSmall({ name: label }) : label
        return (
          <PaletteItem
            key={preset.id}
            value={`preset ${preset.id}`}
            keywords={[name]}
            onSelect={() => {
              done()
              void dispatch(loadPreset(kind, preset.id))
            }}
          >
            <Shapes aria-hidden />
            {name}
          </PaletteItem>
        )
      })}
    </PaletteGroup>
  )
}

export function SettingItems({ done }: GroupProps) {
  const { setMode } = useTheme()
  const current = useLocale()
  const dialogs = useShellDialogs()
  // where the browser offers to install the app
  const installable = useSyncExternalStore(subscribeInstall, canInstall, () => false)
  const themes = [
    { mode: 'dark', label: m.topBar_theme_dark(), icon: Moon },
    { mode: 'light', label: m.topBar_theme_light(), icon: Sun },
    { mode: 'system', label: m.topBar_theme_system(), icon: Monitor },
  ] as const
  return (
    <PaletteGroup heading={m.palette_groupSettings()}>
      {themes.map((theme) => (
        <PaletteItem
          key={theme.mode}
          value={`theme ${theme.mode}`}
          keywords={[theme.label, m.topBar_theme_menu()]}
          onSelect={() => {
            done()
            setMode(theme.mode)
          }}
        >
          <theme.icon aria-hidden />
          {m.topBar_theme_current({ theme: theme.label })}
        </PaletteItem>
      ))}
      {locales
        .filter((locale) => locale !== current)
        .map((locale) => (
          <PaletteItem
            key={locale}
            value={`language ${locale}`}
            keywords={[localeNames[locale], m.topBar_language()]}
            onSelect={() => {
              done()
              void changeLocale(locale)
            }}
          >
            <Languages aria-hidden />
            <span lang={locale}>{localeNames[locale]}</span>
          </PaletteItem>
        ))}
      {/* the way to every key and gesture, also on phones (no ? key there) */}
      <PaletteItem
        value="shortcuts"
        keywords={[m.shortcuts_title()]}
        onSelect={() => {
          done()
          dialogs.open('shortcuts')
        }}
      >
        <Keyboard aria-hidden />
        {m.shortcuts_title()}
        <PaletteShortcut>
          {shellDialogKeys.shortcuts.map((key) => (
            <Kbd key={hotkeyLabel(key)}>{hotkeyLabel(key)}</Kbd>
          ))}
        </PaletteShortcut>
      </PaletteItem>
      {installable && (
        <PaletteItem
          value="install"
          keywords={[m.install_app()]}
          onSelect={() => {
            done()
            void install()
          }}
        >
          <Download aria-hidden />
          {m.install_app()}
        </PaletteItem>
      )}
    </PaletteGroup>
  )
}
