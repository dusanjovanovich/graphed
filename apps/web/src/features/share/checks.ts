// Checks for payloads, by hand rather than with zod: the schema features
// this needs would otherwise join the initial JS, which shares zod with the
// engine. The structure itself is then checked by its schema.
export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
export const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
export const isString = (v: unknown): v is string => typeof v === 'string'
