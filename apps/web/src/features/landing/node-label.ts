import { m } from '@/paraglide/messages.js'

import type { NodeId } from './graph'

// A node's label, drawn inside its disc (short: the disc is the size of
// a word)
export const nodeLabel = (id: NodeId): string =>
  ({
    you: m.landing_nodeYou(),
    build: m.rail_build(),
    graphs: m.landing_nodeGraphs(),
    trees: m.landing_nodeTrees(),
    keys: m.landing_nodeKeys(),
    sets: m.landing_nodeSets(),
    run: m.rail_run(),
    learn: m.rail_learn(),
    cpp: m.landing_nodeCpp(),
    free: m.landing_nodeFree(),
    next: m.landing_nodeNext(),
    open: m.landing_nodeGo(),
  })[id]

// The "next" prefix before the upcoming stop's label, except before the
// stop called Next ("next · Next" says it twice)
export const marksUpNext = (id: NodeId, next: boolean): boolean => next && id !== 'next'
