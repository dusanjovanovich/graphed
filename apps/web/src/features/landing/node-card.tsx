import type { ReactNode } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  Ban,
  Braces,
  Copy,
  Download,
  EyeOff,
  FileCode,
  Gauge,
  Hammer,
  Lightbulb,
  ListOrdered,
  MousePointerClick,
  Rewind,
  Scale,
  UserX,
} from 'lucide-react'

import { Button, DisplayHeading, Lead, ScreenshotFrame } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { paths, type StructureKind } from '@/routing'

import { columnsLayout, type Columns } from './card-columns'
import { Hero, OpenApp } from './hero'
import { mediaSizes } from './media-sizes'
import { SPINE_HERO } from './overview'
import { Points, type Point } from './points'
import { RequestLog } from './request-log'
import { shots } from './shots'
import { FamilyCard } from './family-card'
import { NextCard } from './next-card'
import { isSatellite, type NodeId } from './graph'

// the structure whose C++ the C++ node shows and links to
const CPP_SHOWN: StructureKind = 'tree'

// the nodes that say a paragraph and three points beside a picture
type TextNode = 'build' | 'run' | 'learn' | 'cpp' | 'free'

// What each node says: its heading, a paragraph, three points, and a way
// into the app if it has one.
function words(id: TextNode): {
  title: string
  body: string
  points: readonly Point[]
  link?: { to: string; label: string }
} {
  switch (id) {
    case 'build':
      return {
        title: `${m.landing_buildTitle()} ${m.landing_buildTitleAccent()}`,
        body: m.landing_buildBody(),
        points: [
          { icon: MousePointerClick, term: m.landing_buildDraw(), body: m.landing_buildDrawBody() },
          { icon: Scale, term: m.landing_buildWeigh(), body: m.landing_buildWeighBody() },
          { icon: Download, term: m.landing_buildImport(), body: m.landing_buildImportBody() },
        ],
      }
    case 'run':
      return {
        title: `${m.landing_runTitle()} ${m.landing_runTitleAccent()}`,
        body: m.landing_runBody(),
        points: [
          {
            icon: ListOrdered,
            term: m.landing_runAlgorithms(),
            body: m.landing_runAlgorithmsBody(),
          },
          { icon: Rewind, term: m.landing_runScrub(), body: m.landing_runScrubBody() },
          { icon: Gauge, term: m.landing_runState(), body: m.landing_runStateBody() },
        ],
      }
    case 'learn':
      return {
        title: `${m.landing_learnTitle()} ${m.landing_learnTitleAccent()}`,
        body: m.landing_learnBody(),
        points: [
          { icon: Lightbulb, term: m.landing_learnIdea(), body: m.landing_learnIdeaBody() },
          { icon: Gauge, term: m.landing_learnCost(), body: m.landing_learnCostBody() },
          { icon: Braces, term: m.landing_learnCode(), body: m.landing_learnCodeBody() },
        ],
      }
    case 'cpp':
      return {
        title: `${m.landing_cppTitle()} ${m.landing_cppTitleAccent()}`,
        body: m.landing_cppBody(),
        points: [
          { icon: Hammer, term: m.landing_cppScratch(), body: m.landing_cppScratchBody() },
          { icon: FileCode, term: m.landing_cppAlgorithms(), body: m.landing_cppAlgorithmsBody() },
          { icon: Copy, term: m.landing_cppCopy(), body: m.landing_cppCopyBody() },
        ],
        link: { to: paths.learnCpp(CPP_SHOWN), label: m.landing_cppOpen() },
      }
    case 'free':
      return {
        title: m.landing_principlesTitle(),
        body: m.landing_freeLine(),
        points: [
          { icon: UserX, term: m.landing_noAccounts(), body: m.landing_noAccountsBody() },
          { icon: Ban, term: m.landing_noAds(), body: m.landing_noAdsBody() },
          { icon: EyeOff, term: m.landing_noAnalytics(), body: m.landing_noAnalyticsBody() },
        ],
      }
  }
}

// `reveal` off in the world, whose cards move by transform, not by scrolling
function media(id: TextNode, columns: { media: number } | undefined, current: boolean): ReactNode {
  const frame = { reveal: !columns, sizes: mediaSizes(columns) }
  switch (id) {
    case 'build':
      return <ScreenshotFrame shot={shots.build} alt={m.landing_buildShot()} {...frame} />
    case 'run':
      return <ScreenshotFrame shot={shots.run} alt={m.landing_runShot()} {...frame} />
    case 'learn':
      return <ScreenshotFrame shot={shots.learn} alt={m.landing_learnShot()} {...frame} />
    case 'cpp':
      return <ScreenshotFrame shot={shots.cpp} alt={m.landing_cppShot()} {...frame} />
    case 'free':
      // its lines slide in as the reader arrives, not while it waits unseen
      return <RequestLog key={current ? 'read' : 'waiting'} />
  }
}

// What a node holds. With `columns` (wide screens) the text and the media
// sit side by side at those widths; without, they stack. The page's h1 is
// the first node's. `current`: the node being read (the world says so; on
// the spine every card counts as read when it shows).
export function NodeCard({
  id,
  columns,
  current = true,
}: {
  id: NodeId
  columns?: Columns | undefined
  current?: boolean | undefined
}) {
  // on the spine (the world's opening shows it beside the small world)
  if (id === 'you') return <Hero size={SPINE_HERO} />
  if (id === 'open')
    return (
      <div className="flex flex-col gap-7">
        <DisplayHeading id="open-title" size={2}>
          {m.landing_endTitle()} {m.landing_endTitleAccent()}
        </DisplayHeading>
        <OpenApp />
        <p className="font-mono text-caption text-muted-foreground">{m.landing_endNote()}</p>
      </div>
    )
  if (id === 'graphs' || id === 'trees' || id === 'keys' || id === 'sets')
    return <FamilyCard family={id} columns={columns} />
  if (id === 'next') return <NextCard columns={columns} />
  const { title, body, points, link } = words(id)
  return (
    <div {...columnsLayout(columns)}>
      <div className="flex flex-col gap-5">
        {/* a step below the headline, beside the media on two lines */}
        <DisplayHeading id={`${id}-title`} level={isSatellite(id) ? 3 : 2} size={3}>
          {title}
        </DisplayHeading>
        <Lead>{body}</Lead>
        <Points points={points} />
        {link && (
          <Button asChild variant="outline" className="self-start">
            <Link to={link.to}>
              {link.label}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        )}
      </div>
      {media(id, columns, current)}
    </div>
  )
}
