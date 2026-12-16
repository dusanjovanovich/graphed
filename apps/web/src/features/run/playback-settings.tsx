import { Gauge, ListTree, SlidersHorizontal } from 'lucide-react'

import {
  ChoiceItems,
  CommandButton,
  CommandSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuSeparator,
  Inline,
  MenuButton,
  Toggle,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { useAppDispatch, useAppSelector } from '@/store'
import {
  PLAYBACK_SPEEDS,
  detailedStepsToggled,
  playbackSpeedChanged,
  selectDetailedSteps,
  selectPlaybackSpeed,
} from '@/store/preferences'

const speedText = (speed: number) => m.timeline_speedValue({ speed: String(speed) })

function SpeedItems() {
  const speed = useAppSelector(selectPlaybackSpeed)
  const dispatch = useAppDispatch()
  return (
    <ChoiceItems
      label={m.timeline_speed()}
      value={String(speed)}
      choices={PLAYBACK_SPEEDS.map((option) => ({
        value: String(option),
        label: speedText(option),
      }))}
      onChange={(next) => dispatch(playbackSpeedChanged(Number(next)))}
    />
  )
}

// Speed and detail, at the end of the timeline. Wide screens show both;
// phones fold them into one menu so the dock fits.
export function PlaybackSettings() {
  const speed = useAppSelector(selectPlaybackSpeed)
  const detailed = useAppSelector(selectDetailedSteps)
  const dispatch = useAppDispatch()
  return (
    <>
      <CommandSeparator />
      <Inline gap="0.5" className="max-md:hidden">
        <MenuButton
          align="end"
          trigger={
            // a command button like the rest of the dock: the value shows,
            // the label says what it is
            <CommandButton
              icon={Gauge}
              label={m.timeline_speedCurrent({ speed: speedText(speed) })}
              text={<span className="font-mono">{speedText(speed)}</span>}
              showLabel
              menu
            />
          }
        >
          <SpeedItems />
        </MenuButton>
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={detailed}
              onPressedChange={() => dispatch(detailedStepsToggled())}
              aria-label={m.timeline_detailed()}
            >
              <ListTree aria-hidden />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>{m.timeline_detailed()}</TooltipContent>
        </Tooltip>
      </Inline>
      <MenuButton
        align="end"
        trigger={
          <CommandButton icon={SlidersHorizontal} label={m.timeline_more()} className="md:hidden" />
        }
      >
        <SpeedItems />
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          checked={detailed}
          onCheckedChange={() => dispatch(detailedStepsToggled())}
        >
          {m.timeline_detailed()}
        </DropdownMenuCheckboxItem>
      </MenuButton>
    </>
  )
}
