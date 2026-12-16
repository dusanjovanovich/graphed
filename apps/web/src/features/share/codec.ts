import { fromPayload, toPayload, type Shared } from './payload'

// A share link's hash: "v2." + base64url(deflate-raw(JSON payload)). The
// browser's CompressionStream does the deflating, so no library is
// needed. Decoding never throws: a damaged link gives a reason.

const VERSION = 'v2'
// links longer than this are offered as a JSON download instead
export const MAX_LINK_HASH = 8 * 1024
// inputs past these are refused before any work (a hostile link)
const MAX_HASH = 64 * 1024
const MAX_JSON = 1024 * 1024

export type DecodeFailure = 'version' | 'corrupt' | 'invalid' | 'tooLarge'
export type Decoded = { ok: true; shared: Shared } | { ok: false; reason: DecodeFailure }

export async function encodeShare(shared: Shared): Promise<string> {
  const deflated = streamOf(JSON.stringify(toPayload(shared))).pipeThrough(
    new CompressionStream('deflate-raw'),
  )
  return `${VERSION}.${toBase64Url(new Uint8Array(await new Response(deflated).arrayBuffer()))}`
}

const fail = (reason: DecodeFailure): Decoded => ({ ok: false, reason })

export async function decodeShare(hash: string): Promise<Decoded> {
  if (hash.length > MAX_HASH) return fail('tooLarge')
  const [prefix = '', body = ''] = hash.split('.', 2)
  if (prefix !== VERSION) return fail('version')
  let data: unknown
  try {
    const bytes = await inflate(fromBase64Url(body))
    if (!bytes) return fail('tooLarge')
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch {
    return fail('corrupt')
  }
  const shared = fromPayload(data)
  return shared ? { ok: true, shared } : fail('invalid')
}

// Inflates up to MAX_JSON bytes; null past that (a zip bomb).
async function inflate(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array | null> {
  const stream = streamOf(bytes).pipeThrough(new DecompressionStream('deflate-raw'))
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  // a reader loop, not for await: Safari iterates streams only lately
  // oxlint-disable-next-line no-await-in-loop -- a stream is read chunk by chunk
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    size += read.value.length
    if (size > MAX_JSON) {
      void reader.cancel()
      return null
    }
    chunks.push(read.value)
  }
  const out = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.length
  }
  return out
}

// a byte stream of text or bytes (a Response body works everywhere,
// unlike Blob.stream in jsdom)
function streamOf(body: string | Uint8Array<ArrayBuffer>): ReadableStream<Uint8Array<ArrayBuffer>> {
  const stream = new Response(body).body
  if (!stream) throw new Error('No body')
  return stream
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  if (!/^[\w-]*$/.test(text)) throw new Error('Not base64url')
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'))
  return Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
}
