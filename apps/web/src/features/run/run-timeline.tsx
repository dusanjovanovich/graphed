import type { Hotkey } from '@graphed/hooks'
import { TimelineDock } from '@graphed/ui'
import { hotkeyLabel } from '@/i18n'
import { playerKeys } from '@/lib/player-keys'
import { m } from '@/paraglide/messages.js'

import { PlaybackSettings } from './playback-settings'
import { usePlayer } from './use-player'

const label = ([hotkey]: readonly Hotkey[]) => (hotkey ? hotkeyLabel(hotkey) : '')

// The timeline under the canvas, driven by the player.
export function RunTimeline() {
  const { position, playing, controls } = usePlayer()
  return (
    <TimelineDock
      index={position.index}
      total={position.total}
      playing={playing}
      onFirst={controls.first}
      onPrevious={controls.previous}
      onTogglePlay={controls.togglePlay}
      onNext={controls.next}
      onLast={controls.last}
      onScrub={controls.scrub}
      end={<PlaybackSettings />}
      labels={{
        label: m.timeline_label(),
        first: m.timeline_first(),
        previous: m.timeline_previous(),
        play: m.timeline_play(),
        pause: m.timeline_pause(),
        next: m.timeline_next(),
        last: m.timeline_last(),
        scrubber: m.timeline_scrubber(),
        position: (index, total) => m.timeline_position({ index, total }),
      }}
      shortcuts={{
        first: label(playerKeys.first),
        previous: label(playerKeys.previous),
        play: label(playerKeys.playPause),
        next: label(playerKeys.next),
        last: label(playerKeys.last),
      }}
    />
  )
}
