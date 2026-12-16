import { ChevronDown, ChevronRight } from 'lucide-react'

import { Button, Heading, Inline, Stack, Text } from '@graphed/ui'
import { VizLegend } from '@graphed/viz'
import { m } from '@/paraglide/messages.js'
import type { StructureKind } from '@/routing'
import { useAppDispatch, useAppSelector } from '@/store'
import { keyToggled, selectKeyOpen } from '@/store/preferences'

import { badgeMeaning } from './badge-meaning'
import { legendLabels, type UsedRoles } from './role-names'
import { runParts } from './structures'

// The key to the canvas: the looks this run uses, and what the number on a
// node means. It is the same at every step, so it folds to its heading once
// read, and stays folded on this device.
export function CanvasKey({
  index,
  used,
  structure,
  algorithm,
}: {
  index: number
  used: UsedRoles
  structure: StructureKind
  algorithm: string
}) {
  const dispatch = useAppDispatch()
  const open = useAppSelector(selectKeyOpen)
  const badge = badgeMeaning(algorithm, structure)
  return (
    <Stack as="section" gap="2" aria-label={m.state_legend()}>
      <Inline gap="1" className="justify-between">
        <Heading level={3} eyebrow index={index}>
          {m.state_legend()}
        </Heading>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-expanded={open}
          aria-label={open ? m.state_legendHide() : m.state_legendShow()}
          onClick={() => dispatch(keyToggled())}
        >
          {open ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />}
        </Button>
      </Inline>
      {open && (
        <>
          <VizLegend labels={legendLabels(used)} nodeShape={runParts(structure).nodeShape} />
          {badge !== undefined && (
            <Inline gap="2">
              {/* a badge as the canvas draws one */}
              <span
                aria-hidden
                className="border border-border-strong bg-surface-3 px-1 font-mono text-micro"
              >
                {'1'}
              </span>
              <Text size="caption">{m.state_badgeKey({ meaning: badge })}</Text>
            </Inline>
          )}
        </>
      )}
    </Stack>
  )
}
