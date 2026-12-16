import { useState } from 'react'
import { Check, FileImage, FileJson, Link, Share, Share2, TriangleAlert } from 'lucide-react'

import {
  Button,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  MenuButton,
  Notice,
} from '@graphed/ui'
import { useCopy } from '@graphed/hooks'
import { m } from '@/paraglide/messages.js'
import { BRAND } from '@/lib/project'

import { useDownloads } from './use-downloads'
import { useShareLink, type ShareLink } from './use-share-link'

// The top bar's Share menu: copy a link to what's on screen (graph, layout
// and, in Run, the step), hand it to the system share sheet, or download
// the graph as JSON or the canvas as SVG.
export function ShareMenu() {
  const build = useShareLink()
  const download = useDownloads()
  const [link, setLink] = useState<ShareLink | null>(null)
  const [downloadFailed, setDownloadFailed] = useState(false)
  const { copy: copyText, status } = useCopy()
  // a download whose code didn't load, or whose structure never did, says so
  const save = (file: () => Promise<void>) => () => {
    setDownloadFailed(false)
    file().catch(() => setDownloadFailed(true))
  }

  const ready = link !== null && !link.tooLarge
  const copy = () => {
    if (!link) return
    void copyText(link.url)
  }
  const systemShare = () => {
    if (link) navigator.share({ title: BRAND, url: link.url }).catch(() => {})
  }

  return (
    <>
      <MenuButton
        align="end"
        width="lg"
        onOpenChange={(open) => {
          setLink(null)
          // a view whose document never loaded has no link to offer
          if (open) void build().then(setLink, () => setLink(null))
        }}
        trigger={
          <Button variant="chrome" size="sm">
            <Share2 aria-hidden />
            {m.topBar_share()}
          </Button>
        }
      >
        <DropdownMenuItem disabled={!ready} onSelect={copy}>
          <Link aria-hidden />
          {m.share_copyLink()}
        </DropdownMenuItem>
        {'share' in navigator && (
          <DropdownMenuItem disabled={!ready} onSelect={systemShare}>
            <Share aria-hidden />
            {m.share_system()}
          </DropdownMenuItem>
        )}
        {link?.tooLarge && (
          <DropdownMenuLabel className="max-w-64 text-caption font-normal text-muted-foreground">
            {m.share_tooLarge()}
          </DropdownMenuLabel>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={save(download.json)}>
          <FileJson aria-hidden />
          {m.share_downloadJson()}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={save(download.svg)}>
          <FileImage aria-hidden />
          {m.share_downloadSvg()}
        </DropdownMenuItem>
      </MenuButton>
      <ShareNotices
        copied={status}
        downloadFailed={downloadFailed}
        onDismiss={() => setDownloadFailed(false)}
      />
    </>
  )
}

// what became of a copy or a download
function ShareNotices({
  copied,
  downloadFailed,
  onDismiss,
}: {
  copied: ReturnType<typeof useCopy>['status']
  downloadFailed: boolean
  onDismiss: () => void
}) {
  return (
    <>
      {copied && (
        <Notice
          tone={copied === 'copied' ? 'success' : 'danger'}
          icon={copied === 'copied' ? <Check aria-hidden /> : <TriangleAlert aria-hidden />}
        >
          {copied === 'copied' ? m.share_copied() : m.share_copyFailed()}
        </Notice>
      )}
      {downloadFailed && (
        <Notice
          tone="danger"
          alert
          icon={<TriangleAlert aria-hidden />}
          onDismiss={onDismiss}
          dismissLabel={m.share_dismiss()}
        >
          {m.share_downloadFailed()}
        </Notice>
      )}
    </>
  )
}
