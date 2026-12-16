// A check that a value is a structure of this kind (every structure says so
// in its `kind`).
export const isKindOf =
  <S extends { kind: string }>(kind: S['kind']) =>
  (value: unknown): value is S =>
    typeof value === 'object' && value !== null && 'kind' in value && value.kind === kind

// Picks the structure a run ended with out of its result: the object in
// `field`, when it says it is a `kind` structure. Anything else is nothing
// to use.
export const pickResult = <S extends { kind: string }>(field: string, kind: S['kind']) => {
  const isStructure = isKindOf<S>(kind)
  return (result: unknown): S | undefined => {
    if (typeof result !== 'object' || result === null || !(field in result)) return undefined
    const value: unknown = Reflect.get(result, field)
    return isStructure(value) ? value : undefined
  }
}
