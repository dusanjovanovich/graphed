import { createAction, type Reducer, type UnknownAction } from '@reduxjs/toolkit'

export interface History<T> {
  past: T[]
  present: T
  future: T[]
}

// Each takes the scope of the history it's for (a document's kind), so
// undo in one structure leaves the others alone.
export const undo = createAction<string>('history/undo')
export const redo = createAction<string>('history/redo')
export const clearHistory = createAction<string>('history/clear')

const HISTORY_LIMIT = 100

// Wraps a reducer with undo/redo for one scope. A step that returns the
// same state object (a no-op, like adding an edge to a missing node) adds
// no history entry.
export function undoable<T>(
  reducer: Reducer<T>,
  { scope, limit = HISTORY_LIMIT }: { scope: string; limit?: number },
): Reducer<History<T>> {
  const initial: History<T> = {
    past: [],
    present: reducer(undefined, { type: '@@history/init' }),
    future: [],
  }

  return (state = initial, action: UnknownAction): History<T> => {
    // undo, redo and clear move through the history; for another scope
    // they change nothing
    if (undo.match(action) || redo.match(action) || clearHistory.match(action)) {
      return action.payload === scope ? travel(state, action.type) : state
    }
    const present = reducer(state.present, action)
    if (present === state.present) return state
    return { past: [...state.past, state.present].slice(-limit), present, future: [] }
  }
}

function travel<T>(state: History<T>, type: string): History<T> {
  if (type === undo.type) {
    const previous = state.past.at(-1)
    if (previous === undefined) return state
    return {
      past: state.past.slice(0, -1),
      present: previous,
      future: [state.present, ...state.future],
    }
  }
  if (type === redo.type) {
    const [next, ...rest] = state.future
    if (next === undefined) return state
    return { past: [...state.past, state.present], present: next, future: rest }
  }
  return state.past.length === 0 && state.future.length === 0
    ? state
    : { past: [], present: state.present, future: [] }
}
