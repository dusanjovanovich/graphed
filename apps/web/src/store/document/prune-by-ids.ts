import { NEW_KEY, type EditorState } from '../editor/slice'

// Keeps the editor's session to what a structure still has: the selection
// to the elements in `ids`, and the key being typed per `keepKey`: 'listed'
// keeps it while its element exists, 'new' keeps only a key for a new
// element, 'none' ends every key. Connect mode and weights are the graph's,
// so they end. Returns the same session when nothing is stale.
export type KeepKey = 'listed' | 'new' | 'none'

export function pruneByIds(
  editor: EditorState,
  ids: Iterable<string>,
  { keepKey }: { keepKey: KeepKey },
): EditorState {
  const present = new Set<string>(ids)
  const { selection, interaction, weightEditing, keyEditing } = editor
  const kept = selection.filter((id) => present.has(id))
  const staleKey =
    keyEditing !== null &&
    (keepKey === 'listed' ? !present.has(keyEditing) : keepKey === 'none' || keyEditing !== NEW_KEY)
  const graphOnly = interaction.kind !== 'select' || weightEditing !== null
  if (kept.length === selection.length && !staleKey && !graphOnly) return editor
  return {
    ...editor,
    selection: kept,
    interaction: { kind: 'select' },
    weightEditing: null,
    keyEditing: staleKey ? null : keyEditing,
  }
}
