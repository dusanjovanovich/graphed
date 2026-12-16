import type { Graph } from '@graphed/engine'

import type { EditorState } from '../../editor/slice'

// The editor's session on a graph never refers to elements that don't exist
// (after a delete, an undo or loading another graph), and edits no weight
// on an unweighted graph. Returns the same session when nothing is stale.
export function pruneGraphSession(editor: EditorState, graph: Graph): EditorState {
  const { nodes, edges, weighted } = graph
  const ids = new Set<string>([...nodes.map((n) => n.id), ...edges.map((e) => e.id)])
  const { selection, interaction, weightEditing } = editor
  const kept = selection.filter((id) => ids.has(id))
  const staleSource =
    interaction.kind === 'connect' && interaction.from !== null && !ids.has(interaction.from)
  const staleWeight = weightEditing !== null && (!weighted || !ids.has(weightEditing))
  // a key is the tree's
  const staleKey = editor.keyEditing !== null
  if (kept.length === selection.length && !staleSource && !staleWeight && !staleKey) return editor
  return {
    ...editor,
    selection: kept,
    interaction: staleSource ? { kind: 'connect', from: null } : interaction,
    weightEditing: staleWeight ? null : weightEditing,
    keyEditing: null,
  }
}
