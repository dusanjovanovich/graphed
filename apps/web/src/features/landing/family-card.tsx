import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'

import { Button, cn, DisplayHeading, ScreenshotFrame } from '@graphed/ui'
import { m } from '@/paraglide/messages.js'
import { paths, type StructureKind } from '@/routing'

import { columnsLayout, type Columns } from './card-columns'
import { isSatellite } from './graph'
import { mediaSizes } from './media-sizes'
import { Points } from './points'
import { families, landingStructures, type FamilyId } from './structures'

const titles: Record<FamilyId, () => string> = {
  graphs: m.landing_familyGraphsTitle,
  trees: m.landing_familyTreesTitle,
  keys: m.landing_familyKeysTitle,
  sets: m.landing_familySetsTitle,
}

// A family of structures (trees and heaps): its title, a button per
// structure when there are several, and the one shown with its paragraph,
// points, a way into its editor and a screenshot. Every structure's text
// sits in the same grid cell, the hidden ones invisible, so the card is as
// tall as its tallest and a switch never moves the page; the screenshot
// keeps its size, and only the shown one's loads.
export function FamilyCard({
  family,
  columns,
}: {
  family: FamilyId
  columns?: Columns | undefined
}) {
  const kinds: readonly StructureKind[] = families[family]
  const [shown, setShown] = useState<StructureKind>(kinds[0] ?? 'graph')
  const current = landingStructures[shown]
  return (
    <div {...columnsLayout(columns)}>
      <div className="flex flex-col gap-5">
        {/* a side trip's heading sits under the node it branches from */}
        <DisplayHeading id={`${family}-title`} level={isSatellite(family) ? 3 : 2} size={3}>
          {titles[family]()}
        </DisplayHeading>
        {/* toggle buttons, not tabs: the page's own buttons, and the
            panels below are its text, not separate views */}
        {kinds.length > 1 && (
          <fieldset aria-labelledby={`${family}-title`} className="flex flex-wrap gap-cluster">
            {kinds.map((kind) => (
              <Button
                key={kind}
                size="sm"
                variant={kind === shown ? 'default' : 'outline'}
                aria-pressed={kind === shown}
                // a full finger's height on phones
                className="max-sm:h-11"
                onClick={() => setShown(kind)}
              >
                {landingStructures[kind].label()}
              </Button>
            ))}
          </fieldset>
        )}
        <div className="grid">
          {kinds.map((kind) => {
            const entry = landingStructures[kind]
            return (
              <div
                key={kind}
                inert={kind !== shown}
                className={cn(
                  'col-start-1 row-start-1 flex flex-col gap-4',
                  kind !== shown && 'invisible',
                )}
              >
                <p className="text-read text-muted-foreground">{entry.body()}</p>
                <Points points={entry.points()} />
                <Button asChild variant="outline" className="self-start">
                  <Link to={paths.build(kind)}>
                    {entry.open()}
                    <ArrowRight aria-hidden />
                  </Link>
                </Button>
              </div>
            )
          })}
        </div>
      </div>
      <ScreenshotFrame
        key={shown}
        shot={current.shot}
        alt={current.alt()}
        reveal={!columns}
        sizes={mediaSizes(columns)}
      />
    </div>
  )
}
