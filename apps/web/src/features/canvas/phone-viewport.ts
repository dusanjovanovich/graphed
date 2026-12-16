import type { ComponentProps } from 'react'

import type { RoleMap } from '@graphed/engine'
import { useMediaQuery } from '@graphed/hooks'
import type { GraphCanvas } from '@graphed/viz'

import { isEdgeElement } from './adapters'

type ViewportOptions = NonNullable<ComponentProps<typeof GraphCanvas>['viewport']>

// The smallest scale a phone canvas fits to: node labels (12 px at scale 1)
// stay about 11 px on screen. A structure wider than that starts framed on
// its root, the user pans to see the rest, and Fit shows everything.
const PHONE_FIT_FLOOR = 0.9

// The canvas's viewport options, with the phone's fit floor on a phone.
export function usePhoneViewport(options: ViewportOptions = {}): ViewportOptions {
  const phone = !useMediaQuery('(min-width: 48rem)', true)
  return phone ? { ...options, minFitScale: PHONE_FIT_FLOOR } : options
}

// The node a step is at, for a canvas to follow on a phone: the first node
// with the role `current`, if there is one. Elsewhere the structure fits the
// screen and a hand-set zoom stays where it was put.
export function useCurrentNode(roles: RoleMap | undefined): string | undefined {
  const phone = !useMediaQuery('(min-width: 48rem)', true)
  if (!phone) return undefined
  return Object.entries(roles ?? {}).find(
    ([id, role]) => role === 'current' && !isEdgeElement(id),
  )?.[0]
}
