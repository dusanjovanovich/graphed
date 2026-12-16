// The JSON file Graphed exports and imports: the share payload, readable,
// with a header saying what it is. Version 2, like the link format.
export const FORMAT = 'graphed'
export const VERSION = 2

// The payload in a Graphed file of a version this app reads; null for
// anything else (not JSON, another format, another version).
export function readFile(text: string): Record<string, unknown> | null {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return null
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null
  if (!('format' in data) || data.format !== FORMAT) return null
  if (!('version' in data) || data.version !== VERSION) return null
  return data
}
