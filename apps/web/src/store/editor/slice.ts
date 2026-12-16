import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

import type {
  EdgeId,
  ElementId,
  BtreeElementId,
  HuffmanElementId,
  SegElementId,
  SegItemId,
  TrieElementId,
  UfId,
  HeapElementId,
  HeapItemId,
  NodeId,
  TreeElementId,
  TreeNodeId,
} from '@graphed/engine'

import { documentLoaded, type DocumentKind } from '../document/slice'

// Session state of the editor: not persisted, not undoable.

// What a click on a node means right now. A union, so a connect source
// can't exist outside connect mode.
// an element of the structure being edited
export type SelectedId =
  | ElementId
  | TreeElementId
  | HeapElementId
  | BtreeElementId
  | TrieElementId
  | HuffmanElementId
  | UfId
  | SegElementId
// a key being typed: a tree node's, a heap item's or a segment tree's
// value, or a new one (a B-tree's key, a trie's word, a Huffman text)
export const NEW_KEY = 'new-key'
export type KeyedId = TreeNodeId | HeapItemId | SegItemId | typeof NEW_KEY

/** @public */
export type Interaction = { kind: 'select' } | { kind: 'connect'; from: NodeId | null }

export interface EditorState {
  // the structure the session belongs to: Build edits one at a time
  structure: DocumentKind
  // the selected elements of that structure (a graph's, a tree's or a heap's)
  selection: SelectedId[]
  interaction: Interaction
  // the edge whose weight is being typed in place, if any
  weightEditing: EdgeId | null
  // the tree node or heap item whose key is being typed, or a new key, if any
  keyEditing: KeyedId | null
  // the import dialog is open
  importing: boolean
  // the last seed used for a random graph
  randomSeed: number
}

const SELECT: Interaction = { kind: 'select' }

const initialState: EditorState = {
  structure: 'graph',
  selection: [],
  interaction: SELECT,
  weightEditing: null,
  keyEditing: null,
  importing: false,
  randomSeed: 0,
}

export const editorSlice = createSlice({
  name: 'editor',
  initialState,
  reducers: {
    // Build shows a structure; another one's selection and modes end
    editorOpened(state, action: PayloadAction<DocumentKind>) {
      const current: string = state.structure
      if (current === action.payload) return
      state.structure = action.payload
      state.selection = []
      state.interaction = SELECT
      state.weightEditing = null
      state.keyEditing = null
      state.importing = false
    },
    selectionSet(state, action: PayloadAction<SelectedId[]>) {
      state.selection = action.payload
    },
    selectionToggled(state, action: PayloadAction<SelectedId>) {
      const id = action.payload
      state.selection = state.selection.includes(id)
        ? state.selection.filter((x) => x !== id)
        : [...state.selection, id]
    },
    selectionCleared(state) {
      state.selection = []
    },
    connectModeEntered(state, action: PayloadAction<NodeId | null>) {
      state.interaction = { kind: 'connect', from: action.payload }
    },
    // only meaningful while connecting; ignored otherwise
    connectSourceSet(state, action: PayloadAction<NodeId | null>) {
      if (state.interaction.kind === 'connect') state.interaction.from = action.payload
    },
    // e.g. leaving the Build view
    connectModeExited(state) {
      state.interaction = SELECT
    },
    weightEditStarted(state, action: PayloadAction<EdgeId>) {
      state.weightEditing = action.payload
    },
    weightEditEnded(state) {
      state.weightEditing = null
    },
    keyEditStarted(state, action: PayloadAction<KeyedId>) {
      state.keyEditing = action.payload
    },
    keyEditEnded(state) {
      state.keyEditing = null
    },
    importOpened(state) {
      state.importing = true
    },
    importClosed(state) {
      state.importing = false
    },
    randomSeedAdvanced(state) {
      state.randomSeed += 1
    },
  },
  extraReducers: (builder) => {
    // a different document: nothing from the old one stays selected
    builder.addCase(documentLoaded, (state) => {
      state.selection = []
      state.interaction = SELECT
      state.weightEditing = null
      state.keyEditing = null
    })
  },
})

export const {
  editorOpened,
  selectionSet,
  selectionToggled,
  selectionCleared,
  connectModeEntered,
  connectSourceSet,
  connectModeExited,
  weightEditStarted,
  weightEditEnded,
  keyEditStarted,
  keyEditEnded,
  importOpened,
  importClosed,
  randomSeedAdvanced,
} = editorSlice.actions
