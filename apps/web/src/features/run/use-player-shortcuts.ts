import { targetUsesKey, useHotkeys, type Hotkey } from '@graphed/hooks'
import { playerKeys } from '@/lib/player-keys'
import { useAppDispatch, useAppSelector } from '@/store'
import { speedStepped } from '@/store/player'
import { detailedStepsToggled, selectSingleKeys } from '@/store/preferences'

import { usePlayer } from './use-player'

interface PlayerKey {
  keys: readonly Hotkey[]
  run: () => void
}

// The player's keys. Mounted by the Run view, so they exist only there and
// ship in its chunk. Ignored while typing, and when the focused control
// uses the key itself.
export function usePlayerShortcuts() {
  const { controls } = usePlayer()
  const dispatch = useAppDispatch()
  const characterKeys = useAppSelector(selectSingleKeys)
  const keys: PlayerKey[] = [
    { keys: playerKeys.playPause, run: controls.togglePlay },
    { keys: playerKeys.previous, run: controls.previous },
    { keys: playerKeys.next, run: controls.next },
    { keys: playerKeys.first, run: controls.first },
    { keys: playerKeys.last, run: controls.last },
    { keys: playerKeys.slower, run: () => dispatch(speedStepped(-1)) },
    { keys: playerKeys.faster, run: () => dispatch(speedStepped(1)) },
    { keys: playerKeys.detailed, run: () => dispatch(detailedStepsToggled()) },
  ]
  useHotkeys(
    keys,
    (item) => item.keys,
    (item) => item.run(),
    { skip: targetUsesKey, characterKeys },
  )
}
