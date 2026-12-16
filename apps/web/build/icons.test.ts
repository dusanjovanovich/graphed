import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const publicDir = join(import.meta.dirname, '../public')

// a PNG's width and height, from its IHDR chunk
const pngSize = (file: Buffer) => `${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`

describe('icons', () => {
  it('exist at the sizes the manifest states', () => {
    const manifest = JSON.parse(readFileSync(join(publicDir, 'manifest.webmanifest'), 'utf8')) as {
      icons: { src: string; sizes: string; type: string }[]
    }
    const pngs = manifest.icons.filter((i) => i.type === 'image/png')
    expect(pngs.map((i) => `${i.src} ${pngSize(readFileSync(join(publicDir, i.src)))}`)).toEqual(
      pngs.map((i) => `${i.src} ${i.sizes}`),
    )
  })

  it('include the browser and home-screen ones index.html links', () => {
    const html = readFileSync(join(import.meta.dirname, '../index.html'), 'utf8')
    expect(html).toContain('href="/favicon.ico"')
    expect(html).toContain('href="/icons/apple-touch-icon.png"')
    expect(pngSize(readFileSync(join(publicDir, 'icons/apple-touch-icon.png')))).toBe('180x180')
    // an .ico with one 32px PNG inside
    const ico = readFileSync(join(publicDir, 'favicon.ico'))
    expect(ico.readUInt16LE(2)).toBe(1)
    expect(pngSize(ico.subarray(22))).toBe('32x32')
  })
})
