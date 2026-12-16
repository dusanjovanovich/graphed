import { isSatellite, STOPS, type NodeId } from '../src/features/landing/graph.ts'
import { heroSize, OVERVIEW } from '../src/features/landing/overview.ts'
import { CARD_X, DISC, PANEL_FROM, PANEL_SPACE } from '../src/features/landing/world.ts'

// The landing page's part of the first frame: its header, and its opening
// placed exactly where the page puts it (the small world and the headline on
// wide screens, the spine's first item on phones), in plain HTML and CSS.

// the texts the landing's frame shows, by the key its elements name in data-ff
export const LANDING_KEYS = {
  line1: 'landing_heroLine1',
  line2: 'landing_heroLine2',
  lead: 'landing_heroLead',
  open: 'landing_openApp',
  hint: 'landing_scrollHint',
  here: 'landing_youAreHere',
  you: 'landing_nodeYou',
  build: 'rail_build',
  graphs: 'landing_nodeGraphs',
  trees: 'landing_nodeTrees',
  keys: 'landing_nodeKeys',
  sets: 'landing_nodeSets',
  run: 'rail_run',
  learn: 'rail_learn',
  cpp: 'landing_nodeCpp',
  free: 'landing_nodeFree',
  next: 'landing_nodeNext',
  go: 'landing_nodeGo',
  progress: 'landing_progress',
} as const
type LandingKey = keyof typeof LANDING_KEYS
// a text the frame shows: an element that names its key, its English text inside
export type Text = (key: LandingKey) => string

// the key of the label a node's dot carries
const labelOf = (id: NodeId): LandingKey => (id === 'open' ? 'go' : id === 'you' ? 'here' : id)

// the app's logo (Lucide's waypoints), as the top bars draw it
export const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide size-5 shrink-0 text-indicator"><path d="m10.586 5.414-5.172 5.172"/><path d="m18.586 13.414-5.172 5.172"/><path d="M 6 12h12"/><circle cx="12" cy="20" r="2"/><circle cx="12" cy="4" r="2"/><circle cx="20" cy="12" r="2"/><circle cx="4" cy="12" r="2"/></svg>`
const ICON =
  'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
const ARROW = `<svg ${ICON} class="lucide size-4 shrink-0"><path d="M 5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`
const MOUSE = `<svg ${ICON} class="lucide size-4"><rect x="5" y="2" width="14" height="20" rx="7"/><path d="M 12 6v4"/></svg>`
export const WORDMARK =
  '<span class="font-heading text-subtitle font-semibold tracking-tight">graphed</span>'

// the landing page's button look, at its two sizes
const BUTTON =
  'inline-flex shrink-0 items-center justify-center border border-transparent font-medium whitespace-nowrap bg-primary text-primary-foreground'
const SMALL = `${BUTTON} h-7 gap-1 px-2.5 text-label ml-2`
const LARGE = `${BUTTON} h-9 gap-1.5 px-2.5 text-body self-start`

// a node's swatch (the canvas's disc): the current look, ringed and pulsing,
// or the idle one
const RING =
  '<circle cx="50" cy="50" r="49" fill="none" class="stroke-node-current" stroke-width="2"/>'
function swatch(current: boolean, ring: string): string {
  const disc = current
    ? '<circle r="15" class="fill-node-current stroke-node-current" stroke-width="2.5"/>'
    : '<circle r="15" class="fill-node stroke-node-ring" stroke-width="2"/>'
  return [
    current
      ? `<svg viewBox="0 0 100 100" class="absolute overflow-visible pulse-ring ${ring}">${RING}</svg><svg viewBox="0 0 100 100" class="absolute overflow-visible ${ring}">${RING}</svg>`
      : '',
    `<svg viewBox="-18 -18 36 36" class="shrink-0 size-full">${disc}</svg>`,
  ].join('')
}

function hero(t: Text, size: string, after = ''): string {
  return [
    '<div class="flex flex-col gap-7">',
    `<p class="font-heading text-balance text-foreground text-display-1 font-extrabold tracking-tighter" style="font-size:${size}">`,
    `${t('line1')} <span class="text-accent-flame">${t('line2')}</span></p>`,
    `<p class="max-w-read text-lead text-pretty text-foreground">${t('lead')}</p>`,
    `<span class="${LARGE}">${t('open')}${ARROW}</span>`,
    after,
    '</div>',
  ].join('')
}

export function header(t: Text): string {
  return [
    '<div class="sticky top-0 z-20 h-topbar bg-topbar text-topbar-foreground">',
    '<div class="flex h-topbar items-center gap-2 px-4 md:px-8">',
    LOGO,
    WORDMARK,
    `<span class="ml-4 font-mono text-caption text-muted-foreground max-sm:hidden">${t('progress')}</span>`,
    `<div class="ml-auto flex items-center gap-1"><span class="${SMALL}">${t('open')}</span></div>`,
    '</div></div>',
  ].join('')
}

// A dot of the small world, its stub when it's a satellite, and its label
// (opening.tsx), placed by the stage's custom properties (STYLE).
function dot(t: Text, id: NodeId, i: number): string {
  const satellite = isSatellite(id)
  const you = id === 'you'
  const at = `style="--i:${i}"`
  const kind = satellite ? ' ff-sat' : ''
  return [
    satellite ? `<div class="ff-stub border-t-2 border-dashed border-edge" ${at}></div>` : '',
    `<div class="ff-dot${kind}" ${at}>${swatch(you, '-inset-1.5')}</div>`,
    `<span class="ff-label${kind} font-mono text-caption whitespace-nowrap ${you ? 'text-accent-flame' : 'text-muted-foreground'}" ${at}>${t(labelOf(id))}</span>`,
  ].join('')
}

// Wide screens with motion: the opening (opening.tsx) where the stage puts
// it: the small world down the spine, the headline beside it.
export function opening(t: Text): string {
  const spine = `<div class="absolute border-l-2 border-dashed border-edge" style="left:calc(var(--spine) - 1px);top:calc(var(--top) + ${OVERVIEW.dot / 2}px);height:calc(${STOPS.length - 1} * var(--step))"></div>`
  const hint = `<p class="flex items-center gap-2 font-mono text-caption text-muted-foreground">${MOUSE}${t('hint')}</p>`
  return [
    '<div class="ff-world ff-stage bg-dots"><div class="ff-geo">',
    `<div class="ff-dots">${spine}${STOPS.map((id, i) => dot(t, id, i)).join('')}</div>`,
    `<div class="ff-hero absolute">${hero(t, 'var(--hero)', hint)}</div>`,
    '</div></div>',
  ].join('')
}

// Phones, and reduced motion: the first item of the spine (graph-path.tsx).
export function path(t: Text, size: string): string {
  return [
    '<div class="ff-path"><div class="mx-auto flex max-w-3xl flex-col px-4 pt-10 pb-16 md:px-8">',
    '<div class="grid ff-row gap-x-4 md:gap-x-6">',
    `<div class="flex flex-col items-center"><div class="relative size-12">${swatch(true, '-inset-1.5')}</div></div>`,
    `<div class="flex min-w-0 flex-col gap-5 pb-16">${hero(t, size)}</div>`,
    '</div></div></div>',
  ].join('')
}

// The stage's geometry in CSS, as world.ts and overview.ts compute it: the
// card's width, the spine's place, the opening's top and the small world's
// row step, from the stage's size (a size container).
export const LANDING_STYLE = `.ff-stage{position:relative;height:calc(100svh - var(--spacing-topbar));container-type:size}
.ff-geo{--inset:0px;--room:calc(100cqw - var(--inset));--mx:clamp(24px,calc(var(--room) * .04),160px);--card:clamp(760px,calc(var(--room) - ${DISC / 2 + CARD_X}px - 2 * var(--mx)),1360px);--spine:calc(var(--inset) + (var(--room) - ${DISC / 2 + CARD_X}px - var(--card)) / 2 + ${DISC / 2}px);--top:clamp(24px,10cqh,160px);--step:calc((100cqh - var(--top) - ${OVERVIEW.bottom + OVERVIEW.dot}px) / ${STOPS.length - 1});--hero:${heroSize('var(--card)', '9cqh')};position:absolute;inset:0}
@container (min-width:${PANEL_FROM}px){.ff-geo{--inset:${PANEL_SPACE}px}}
.ff-hero{left:calc(var(--spine) + ${CARD_X}px);top:var(--top);width:var(--card)}
.ff-dots>*{position:absolute;--y:calc(var(--top) + ${OVERVIEW.dot / 2}px + var(--i) * var(--step));--x:var(--spine);--s:${OVERVIEW.dot}px}
.ff-sat{--x:calc(var(--spine) + ${OVERVIEW.stub}px);--s:${OVERVIEW.satellite}px}
.ff-dot{left:calc(var(--x) - var(--s) / 2);top:calc(var(--y) - var(--s) / 2);width:var(--s);height:var(--s)}
.ff-label{left:calc(var(--x) + var(--s) / 2 + 10px);top:var(--y);transform:translateY(-50%)}
.ff-stub{left:var(--spine);top:calc(var(--y) - 1px);width:${OVERVIEW.stub}px}
.ff-row{grid-template-columns:auto minmax(0,1fr)}`
