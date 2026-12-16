// The app's icons, drawn from public/favicon.svg: `pnpm --filter
// @graphed/web icons`. Chromium renders the SVG at each size (as the
// screenshot script does), so there is no image library. The files are
// committed; run it again when the favicon changes.
/* oxlint-disable no-await-in-loop, no-console -- a script: one page renders the sizes in order and says what it wrote */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { chromium } from '@playwright/test'

const PUBLIC = join(import.meta.dirname, '../public')

// [file, size, inset]: the inset is the share of the tile left as plain
// background around the drawing. Maskable icons keep the drawing inside the
// central 80% safe zone, so any mask shape leaves it whole.
const sizes: [string, number, number][] = [
  ['icons/favicon-32.png', 32, 0],
  ['icons/apple-touch-icon.png', 180, 0.08],
  ['icons/icon-192.png', 192, 0],
  ['icons/icon-512.png', 512, 0],
  ['icons/icon-maskable-512.png', 512, 0.2],
]

// An .ico holding one PNG (allowed since Windows Vista; every browser
// reads it): a 6-byte header, a 16-byte directory entry, then the PNG.
export function ico(png: Buffer, size: number): Buffer {
  const header = Buffer.alloc(22)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type: icon
  header.writeUInt16LE(1, 4) // one image
  header.writeUInt8(size >= 256 ? 0 : size, 6)
  header.writeUInt8(size >= 256 ? 0 : size, 7)
  header.writeUInt8(0, 8) // no palette
  header.writeUInt8(0, 9)
  header.writeUInt16LE(1, 10) // colour planes
  header.writeUInt16LE(32, 12) // bits per pixel
  header.writeUInt32LE(png.length, 14)
  header.writeUInt32LE(22, 18) // where the image starts
  return Buffer.concat([header, png])
}

if (import.meta.main) {
  const svg = await readFile(join(PUBLIC, 'favicon.svg'), 'utf8')
  const background = /<rect[^>]*fill="(#[0-9a-f]{6})"/.exec(svg)?.[1] ?? '#000000'
  const browser = await chromium.launch()
  const page = await browser.newPage()
  try {
    for (const [file, size, inset] of sizes) {
      await page.setViewportSize({ width: size, height: size })
      const pad = Math.round(size * inset)
      await page.setContent(
        `<body style="margin:0;background:${background}"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" style="display:block;margin:${pad}px;width:${size - pad * 2}px;height:${size - pad * 2}px"></body>`,
      )
      await page.locator('img').evaluate((img: HTMLImageElement) => img.decode())
      const png = await page.screenshot({ clip: { x: 0, y: 0, width: size, height: size } })
      await writeFile(join(PUBLIC, file), png)
      console.log(`wrote ${file}`)
      if (size === 32) {
        await writeFile(join(PUBLIC, 'favicon.ico'), ico(png, 32))
        console.log('wrote favicon.ico')
      }
    }
  } finally {
    await browser.close()
  }
}
