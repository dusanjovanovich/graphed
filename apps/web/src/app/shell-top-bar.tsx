import { Link } from 'react-router'
import { Search, Waypoints } from 'lucide-react'

import { Button, Kbd, TopBar } from '@graphed/ui'
import { hotkeyLabel } from '@/i18n'
import { useShellDialogs } from '@/features/help'
import { ShareMenu } from '@/features/share'
import { m } from '@/paraglide/messages.js'
import { WORDMARK } from '@/lib/project'
import { paths } from '@/routing'

import { ShellControls } from './shell-controls'
import { ViewTabs } from './view-tabs'

export function ShellTopBar() {
  const dialogs = useShellDialogs()
  return (
    <TopBar
      title={WORDMARK}
      logo={<Waypoints aria-hidden />}
      renderHome={(brand) => (
        <Link
          to={paths.home()}
          aria-label={m.topBar_home()}
          className="flex items-center gap-2 focus-ring"
        >
          {brand}
        </Link>
      )}
      nav={<ViewTabs />}
    >
      <Button
        variant="chrome"
        size="sm"
        className="text-muted-foreground"
        onClick={() => dialogs.open('palette')}
        onPointerEnter={() => dialogs.warm('palette')}
        onFocus={() => dialogs.warm('palette')}
      >
        <Search aria-hidden />
        <span className="max-sm:sr-only">{m.palette_open()}</span>
        <Kbd className="max-sm:hidden">{hotkeyLabel({ key: 'k', mod: true })}</Kbd>
      </Button>
      <ShareMenu />
      <ShellControls />
    </TopBar>
  )
}
