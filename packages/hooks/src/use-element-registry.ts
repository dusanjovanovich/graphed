import { useCallback, useRef } from 'react'

// Elements keyed by id, collected through callback refs, for code that
// updates the DOM directly (painting positions every frame). An id can own
// several elements, by index (e.g. an edge's hit path and visible path).
//   <path ref={register(edge.id, 1)} />
//   for (const [id, [hit, path]] of get()) ...
export function useElementRegistry<E extends Element>() {
  const elements = useRef(new Map<string, E[]>())
  const register = useCallback(
    (id: string, index = 0) =>
      (element: E | null) => {
        if (element) {
          const list = elements.current.get(id) ?? []
          list[index] = element
          elements.current.set(id, list)
          return
        }
        // an id's elements mount and unmount together (one component)
        elements.current.delete(id)
      },
    [],
  )
  // read it when painting, not during render
  const get = useCallback(() => elements.current, [])
  return { get, register }
}
