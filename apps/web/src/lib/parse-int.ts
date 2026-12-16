// A typed whole number (spaces around it and a minus sign allowed) that
// `fits` the range a structure takes, or undefined.
export function parseIntWithin(text: string, fits: (n: number) => boolean): number | undefined {
  const n = /^\s*-?\d+\s*$/.test(text) ? Number(text) : Number.NaN
  return fits(n) ? n : undefined
}
