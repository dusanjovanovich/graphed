import { EDGES, edgeDrawn, STOPS } from './graph'
import { cardShown, diveAt, dotShown, edgeShown, type Dive } from './overview'
import { cameraAt, DISC, type Layout, type Point } from './world'

// What a frame writes to: the stage (the opening and the faded parts are
// found in it by their data attributes), the world, and each edge's walked
// line.
export interface Surface {
  stage: HTMLElement | null
  world: HTMLElement | null
  edges: ReadonlyMap<string, SVGElement>
}

// what each element was last given, so a frame writes only what changed (a
// write repaints)
const written = new WeakMap<Element, Map<string, string>>()

function write(element: HTMLElement | SVGElement, property: string, value: string) {
  let last = written.get(element)
  if (!last) written.set(element, (last = new Map()))
  if (last.get(property) === value) return
  element.style.setProperty(property, value)
  last.set(property, value)
}

// how visible a part is; one mostly faded out takes no clicks from what
// is coming in
function fade(element: HTMLElement | SVGElement, shown: number) {
  write(element, 'opacity', shown.toFixed(3))
  write(element, 'pointer-events', shown < 0.5 ? 'none' : 'auto')
}

type FadeKind = 'card' | 'dot' | 'edge'
const isFade = (kind: string | undefined): kind is FadeKind =>
  kind === 'card' || kind === 'dot' || kind === 'edge'

// The parts a frame writes to on a stage, found once per layout (a new
// layout renders them anew) instead of on every frame.
interface Parts {
  layout: Layout
  fades: { element: HTMLElement; kind: FadeKind; index: number }[]
  overview: HTMLElement | null
  labels: HTMLElement[]
  panel: HTMLElement | null
  hero: HTMLElement | null
}
const found = new WeakMap<HTMLElement, Parts>()

function partsOf(stage: HTMLElement, layout: Layout): Parts {
  const known = found.get(stage)
  if (known?.layout === layout) return known
  const one = (dive: string) => stage.querySelector<HTMLElement>(`[data-dive="${dive}"]`)
  const parts: Parts = {
    layout,
    fades: [...stage.querySelectorAll<HTMLElement>('[data-fade]')].flatMap((element) => {
      const kind = element.dataset['fade']
      return isFade(kind) ? [{ element, kind, index: Number(element.dataset['stop']) }] : []
    }),
    overview: one('overview'),
    labels: [...stage.querySelectorAll<HTMLElement>('[data-dive="label"]')],
    panel: one('panel'),
    hero: one('hero'),
  }
  found.set(stage, parts)
  return parts
}

// how far a dot's top is below the stage's top, in dots, with the camera
// at `camera`
const roomAbove = (layout: Layout, camera: Point, index: number) => {
  const id = STOPS[index]
  if (id === undefined) return 0
  return (layout.cards[id].y - camera.y + layout.stage.height / 2) / DISC
}

function shownOf(
  { kind, index }: { kind: FadeKind; index: number },
  stop: number,
  layout: Layout,
  camera: Point,
) {
  if (kind === 'card') return cardShown(index, stop)
  if (kind === 'edge') return edgeShown(index, stop)
  return dotShown(index, stop, roomAbove(layout, camera, index))
}

// Paints a place on the walk: the world's position, each edge's walked share,
// how visible each card, dot and edge is, and the opening's dive. Returns the
// nearest stop.
export function paintWorld({ stage, world, edges }: Surface, layout: Layout, stop: number) {
  const camera = cameraAt(layout, stop)
  const dive = diveAt(layout, stop)
  if (world) {
    const x = Math.round(layout.stage.width / 2 - camera.x)
    const y = Math.round(layout.stage.height / 2 - camera.y)
    write(world, 'transform', `translate3d(${x}px, ${y}px, 0)`)
    fade(world, dive.world)
  }
  for (const edge of EDGES) {
    const line = edges.get(edge.join('-'))
    if (line) write(line, 'stroke-dashoffset', (1 - edgeDrawn(edge, stop)).toFixed(3))
  }
  if (!stage) return Math.round(stop)
  const parts = partsOf(stage, layout)
  for (const part of parts.fades) fade(part.element, shownOf(part, stop, layout, camera))
  paintDive(parts, dive)
  return Math.round(stop)
}

// The opening's part of a frame: the small world growing and fading, its
// labels gone first, the panel coming in and the headline leaving. Past the
// first stop nothing here changes, and `write` skips it.
function paintDive({ overview, labels, panel, hero }: Parts, dive: Dive) {
  if (overview) {
    const { x, y, scale, opacity } = dive.overview
    write(
      overview,
      'transform',
      `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`,
    )
    write(overview, 'opacity', opacity.toFixed(3))
  }
  for (const label of labels) write(label, 'opacity', dive.labels.toFixed(3))
  if (panel) fade(panel, dive.panel)
  if (hero) {
    write(hero, 'transform', `translateY(${dive.hero.y.toFixed(1)}px)`)
    fade(hero, dive.hero.opacity)
  }
}
