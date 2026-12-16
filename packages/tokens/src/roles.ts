import type { SemanticToken } from './tokens'

// What each token is for, for the generated palette (PALETTE.md). A
// Record, so a new token without a role doesn't compile. Not imported by
// the app.

export interface TokenDoc {
  group: string
  role: string
}

const layer = (role: string): TokenDoc => ({ group: 'Layers', role })
const text = (role: string): TokenDoc => ({ group: 'Text and lines', role })
const state = (role: string): TokenDoc => ({ group: 'Interaction', role })
const accent = (role: string): TokenDoc => ({ group: 'Display accents', role })
const status = (role: string): TokenDoc => ({ group: 'Status', role })
const code = (role: string): TokenDoc => ({ group: 'Code', role })
const node = (role: string): TokenDoc => ({ group: 'Nodes (viz)', role })
const edge = (role: string): TokenDoc => ({ group: 'Edges (viz)', role })

export const tokenDocs: Record<SemanticToken, TokenDoc> = {
  scrim: layer('behind a modal dialog or sheet: dims what it covers'),
  'surface-1': layer('the frame: page background, rail'),
  'surface-2': layer('panes, bars and cards'),
  'surface-3': layer('flyouts: menus, popovers, notices'),
  canvas: layer('the paper under a structure'),
  'canvas-dot': layer('the paper’s dotted grid'),
  topbar: layer('the top bar (part of the frame)'),
  'topbar-foreground': layer('text and icons on the top bar'),
  'topbar-hover': layer('hover on the top bar (a state layer)'),
  foreground: text('body text'),
  'muted-foreground': text('secondary text, hints, captions'),
  'border-subtle': text('hairlines between panes and rows'),
  'border-strong': text('control outlines, frames'),
  hover: state('hover: a wash of the text color over any surface'),
  pressed: state('pressed and open: a stronger wash'),
  selected: state('a selected row or toggle'),
  'selected-foreground': state('text on selected'),
  indicator: state('the active tab’s bar, the current line’s edge'),
  primary: state('the one primary action; “happening now”'),
  'primary-hover': state('primary, hovered'),
  'primary-pressed': state('primary, pressed'),
  'primary-foreground': state('text on primary'),
  ring: state('the focus outline'),
  'accent-violet': accent('display text in the violet role'),
  'accent-flame': accent('display text in the flame role'),
  'accent-amber': accent('display text in the amber role'),
  'accent-pink': accent('display text in the pink role'),
  'code-keyword': code('keywords: if, return, const, def'),
  'code-type': code('types: int, string, Node, std::'),
  'code-function': code('functions, where defined and called'),
  'code-string': code('strings'),
  'code-number': code('numbers'),
  'code-comment': code('comments'),
  'code-preprocessor': code('#include and decorators'),
  'code-operator': code('operators: = + && ??'),
  destructive: status('danger: errors, deleting'),
  success: status('done, saved'),
  warning: status('needs attention'),
  node: node('a node’s fill'),
  'node-ring': node('a node’s outline'),
  'node-foreground': node('a node’s label'),
  'node-on-role': node('a label on a node filled with a role color'),
  'node-selected': node('selected in the editor'),
  'node-current': node('the node the algorithm is on'),
  'node-frontier': node('waiting: in the queue or stack'),
  'node-visited': node('reached'),
  'node-done': node('finished with'),
  'node-rejected': node('ruled out (its ring)'),
  'node-red': node('a red node of a red-black tree'),
  'node-on-red': node('the label and inner ring on a red node'),
  'node-black': node('a black node of a red-black tree'),
  'node-on-black': node('the label on a black node'),
  edge: edge('an edge'),
  'edge-active': edge('the edge being looked at'),
  'edge-tree': edge('in the result: a tree or a path'),
  'edge-rejected': edge('ruled out'),
  'edge-frontier': edge('leading to a waiting node'),
  'edge-visited': edge('leading to a reached node'),
  'edge-selected': edge('selected in the editor'),
}

// The primitive ramps, in primitives.css order.
export const rampDocs: Record<string, string> = {
  ink: 'violet-tinted neutrals (hue 290): surfaces, text, lines',
  violet: 'the UI accent: selection, focus, tree edges',
  flame: 'orange-red: the primary action and “happening now”',
  amber: 'frontier, waiting',
  pink: 'visited',
  green: 'success',
  red: 'danger (deeper and redder than flame)',
}
