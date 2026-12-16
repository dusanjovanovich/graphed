import { FORMAT, readFile, VERSION } from './file-format'
import { fromPayload, toPayload, type Shared } from './payload'

export function toFile(shared: Shared): string {
  return `${JSON.stringify({ format: FORMAT, version: VERSION, ...toPayload(shared) }, null, 2)}\n`
}

// null when the text isn't a Graphed file of a version this app reads, or
// what it holds doesn't check out
export function fromFile(text: string): Shared | null {
  const file = readFile(text)
  return file && fromPayload(file)
}
