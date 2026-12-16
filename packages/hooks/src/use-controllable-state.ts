import { useCallback, useState } from 'react'

export interface ControllableStateOptions<T> {
  // controlled value; when defined, the component follows it
  value?: T | undefined
  // starting value when uncontrolled
  defaultValue: T
  onChange?: ((value: T) => void) | undefined
}

// The controlled/uncontrolled pattern for design-system components: pass
// `value` to control it, or only `defaultValue` to let it manage itself.
// onChange fires either way.
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: ControllableStateOptions<T>): readonly [T, (next: T) => void] {
  const [internal, setInternal] = useState(defaultValue)
  const controlled = value !== undefined
  const current = controlled ? value : internal

  const setValue = useCallback(
    (next: T) => {
      if (Object.is(next, current)) return
      if (!controlled) setInternal(next)
      onChange?.(next)
    },
    [controlled, current, onChange],
  )

  return [current, setValue] as const
}
